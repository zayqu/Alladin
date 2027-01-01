<?php

namespace Tests\Feature;

use App\Mail\AgentMail;
use App\Models\Order;
use App\Models\ShippingAgent;
use App\Models\ShippingAgentJob;
use App\Models\ShippingQuote;
use App\Models\User;
use App\Support\MoneyConverter;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShippingAgentTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $customer;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Mail::fake();
        Storage::fake('local');
        $this->withoutDefer();
        $this->admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $this->customer = User::factory()->create(['email' => 'buyer@x.test']);
        DB::table('currencies')->updateOrInsert(['code' => 'USD'], ['name' => 'Dollar', 'symbol' => '$', 'decimal_places' => 2, 'rate_to_tzs' => 2500, 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $this->order = Order::create([
            'order_number' => 'ALL-SHIP1', 'user_id' => $this->customer->id, 'customer_name' => 'Asha Buyer', 'customer_phone' => '+254700000001', 'customer_email' => 'buyer@x.test',
            'shipping_address_line1' => 'Secret street 5', 'shipping_city' => 'Mombasa', 'shipping_country' => 'Kenya', 'shipping_by' => 'alladin',
            'payment_method' => 'manual_transfer', 'payment_status' => 'paid', 'order_status' => 'processing', 'subtotal_tzs' => 1000, 'total_tzs' => 1000,
        ]);
        DB::table('order_items')->insert(['order_id' => $this->order->id, 'product_name' => 'Chair', 'sku' => '', 'quantity' => 20, 'unit_price_tzs' => 50, 'line_total_tzs' => 1000]);
    }

    private function as(User $user, string $method, string $path, array $data = []): TestResponse
    {
        Sanctum::actingAs($user);

        return $this->json($method, '/api/v1/'.$path, $data);
    }

    private function agent(string $name): User
    {
        $this->as($this->admin, 'POST', 'admin/saveShippingAgent', ['name' => $name, 'is_public' => false, 'is_active' => true, 'login_email' => strtolower($name).'@agent.test', 'login_password' => 'long-password-1'])->assertOk();

        return User::where('email', strtolower($name).'@agent.test')->firstOrFail();
    }

    private function ask(User ...$agents): void
    {
        $this->as($this->admin, 'POST', "admin/askShippingAgents/{$this->order->id}", ['agents' => array_map(fn ($a) => $a->shipping_agent_id, $agents), 'cartons' => 4, 'weight_kg' => 120.5, 'volume_m3' => 1.2, 'question' => 'Fragile'])->assertOk();
    }

    private function offer(User $agent, float $amount): int
    {
        $id = $this->as($agent, 'GET', 'agent/getJobs')->assertOk()->json('jobs.0.id');
        $this->as($agent, 'POST', "agent/offerPrice/{$id}", ['amount' => $amount, 'currency_code' => 'USD', 'travel_time' => '35 days by sea', 'days' => 10])->assertOk();

        return $id;
    }

    public function test_from_the_first_question_to_the_delivery(): void
    {
        [$ocean, $sky] = [$this->agent('Ocean'), $this->agent('Sky')];
        $this->ask($ocean, $sky);
        Mail::assertSent(AgentMail::class, fn ($mail) => $mail->hasTo('ocean@agent.test') && $mail->about === 'price');

        // Enough to give a price, but not who the customer is.
        $id = $this->as($ocean, 'GET', 'agent/getJobs')->json('jobs.0.id');
        $this->as($ocean, 'GET', "agent/getJob/{$id}")->assertOk()->assertJsonPath('job.city', 'Mombasa')->assertJsonPath('job.step', 'price')->assertJsonPath('job.items.0.quantity', 20)
            ->assertJsonPath('job.deliver_to', null)->assertDontSee('Asha')->assertDontSee('Secret street')->assertDontSee('+2547');
        $this->offer($ocean, 300);
        $other = $this->offer($sky, 900);
        $this->assertContains('agent_prices', array_column($this->as($this->admin, 'GET', 'admin/getDashboardStats')->json('queue'), 'code'));
        $this->as($this->admin, 'GET', 'admin/getOrders?needs=agent')->assertJsonCount(1, 'orders.data');

        // Nobody sees or changes the work of another agent.
        $this->as($sky, 'GET', "agent/getJob/{$id}")->assertNotFound();
        $this->as($sky, 'POST', "agent/refuseJob/{$id}")->assertNotFound();

        $this->as($this->admin, 'POST', "admin/chooseShippingAgent/{$this->order->id}", ['job_id' => $id])->assertOk()->assertJsonPath('agent_jobs.0.step', 'chosen')->assertJsonPath('agent_jobs.0.amount_tzs', (int) ($cost = MoneyConverter::toTzs(300, 'USD')));
        $this->as($ocean, 'POST', "agent/goodsReceived/{$id}")->assertUnprocessable();

        // The customer sees and pays our price, never the agent's.
        $this->as($this->admin, 'POST', "admin/sendShippingQuote/{$this->order->id}", ['amount_tzs' => 1000000])->assertCreated();
        $this->as($this->customer, 'GET', "customer/getMyOrder/{$this->order->id}")->assertOk()->assertDontSee((string) (int) $cost)->assertDontSee('Ocean');
        $quote = ShippingQuote::sole()->id;
        $this->as($this->customer, 'POST', "customer/answerShippingQuote/{$this->order->id}", ['quote_id' => $quote, 'accept' => true])->assertOk();
        $this->as($this->admin, 'POST', "admin/markShippingPaid/{$this->order->id}", $this->bankMoney(1000000, ['quote_id' => $quote]))->assertOk();
        Mail::assertSent(AgentMail::class, fn ($mail) => $mail->about === 'collect' && $mail->hasTo('ocean@agent.test'));
        $this->assertSame('closed', ShippingAgentJob::find($other)->step());
        $this->as($sky, 'GET', "agent/getJob/{$other}")->assertOk()->assertDontSee('Asha');

        $this->as($ocean, 'GET', "agent/getJob/{$id}")->assertJsonPath('job.step', 'collect')->assertJsonPath('job.deliver_to.customer_name', 'Asha Buyer');
        $this->as($ocean, 'POST', "agent/goodsReceived/{$id}")->assertOk();
        $this->assertSame('shipped', $this->order->fresh()->order_status);
        $place = DB::table('shipping_locations')->insertGetId(['name' => 'At sea', 'is_active' => true, 'sort_order' => 5]);
        $this->as($ocean, 'POST', "agent/updatePlace/{$id}", ['shipping_location_id' => $place, 'note' => 'Ship left'])->assertOk();
        $this->as($this->customer, 'GET', "customer/getMyOrder/{$this->order->id}")->assertJsonPath('route.now', 'At sea')->assertSee('Ship left');

        // Nothing is finished without a proof.
        $this->as($ocean, 'POST', "agent/goodsDelivered/{$id}")->assertUnprocessable();
        $this->as($ocean, 'POST', "agent/addHandoverFiles/{$id}", ['files' => [UploadedFile::fake()->image('signed.jpg')]])->assertCreated();
        $file = DB::table('handover_files')->value('id');
        $this->as($ocean, 'GET', "agent/getHandoverFile/{$file}")->assertOk();
        $this->as($sky, 'GET', "agent/getHandoverFile/{$file}")->assertNotFound();
        $this->as($ocean, 'POST', "agent/goodsDelivered/{$id}")->assertOk();
        $this->assertSame('delivered', $this->order->fresh()->order_status);
        $this->as($ocean, 'GET', 'agent/getJobs')->assertJsonPath('jobs.0.step', 'done');
    }

    public function test_an_agent_is_no_staff_and_no_longer_comes_in_when_switched_off(): void
    {
        $ocean = $this->agent('Ocean');
        foreach (['admin/getOrders', 'admin/getDashboardStats', 'admin/getShippingAgents', 'admin/getMyPermissions'] as $path) {
            $this->as($ocean, 'GET', $path)->assertForbidden();
        }
        $this->as($this->customer, 'GET', 'agent/getJobs')->assertForbidden();
        $this->as($this->admin, 'GET', 'agent/getJobs')->assertForbidden();

        $this->app['auth']->forgetGuards();
        $signIn = ['email' => 'ocean@agent.test', 'password' => 'long-password-1'];
        $token = $this->postJson('/api/v1/admin/adminSignin', $signIn)->assertOk()->assertJsonPath('user.is_agent', true)->json('token');
        $this->assertSame(1, $ocean->tokens()->count());
        $this->as($this->admin, 'POST', 'admin/saveShippingAgent', ['id' => $ocean->shipping_agent_id, 'name' => 'Ocean', 'is_public' => true, 'is_active' => false])->assertOk();
        $this->assertSame(0, $ocean->tokens()->count());
        $this->postJson('/api/v1/admin/adminSignin', $signIn)->assertUnauthorized();
        $this->as($ocean, 'GET', 'agent/getJobs')->assertForbidden();
        $this->getJson('/api/v1/getShippingAgentsPublic')->assertOk()->assertJsonCount(0, 'agents');

        // The email of a customer or of the staff can never become an agent.
        $this->as($this->admin, 'POST', 'admin/saveShippingAgent', ['name' => 'X', 'is_public' => false, 'is_active' => true, 'login_email' => 'buyer@x.test', 'login_password' => 'long-password-1'])->assertUnprocessable();
        $this->assertSame(1, ShippingAgent::count());
    }

    public function test_customers_see_only_agents_who_agreed_and_no_contact_or_price(): void
    {
        $this->as($this->admin, 'POST', 'admin/saveShippingAgent', ['name' => 'Open Sea', 'contact_name' => 'Li', 'phone' => '+86 1', 'about' => 'Weekly ships', 'countries' => 'Kenya, Ghana', 'is_public' => true, 'is_active' => true])->assertOk();
        $this->agent('Hidden');
        $this->getJson('/api/v1/getShippingAgentsPublic')->assertJsonCount(1, 'agents')->assertJsonPath('agents.0.countries', 'Kenya, Ghana')->assertDontSee('+86')->assertDontSee('Li"');
        $this->getJson('/api/v1/getStoreThemePublic')->assertJsonPath('theme.has_shipping_agents', true);
    }

    public function test_a_cancelled_or_unpaid_order_needs_no_agent(): void
    {
        $ocean = $this->agent('Ocean');
        $this->ask($ocean);
        $id = $this->offer($ocean, 300);
        $this->order->update(['order_status' => 'cancelled']);
        $this->as($ocean, 'GET', "agent/getJob/{$id}")->assertJsonPath('job.step', 'cancelled');
        $this->as($ocean, 'POST', "agent/offerPrice/{$id}", ['amount' => 1, 'currency_code' => 'USD', 'travel_time' => 'x', 'days' => 1])->assertUnprocessable();
        $this->as($this->admin, 'POST', "admin/chooseShippingAgent/{$this->order->id}", ['job_id' => $id])->assertUnprocessable();
        $this->as($this->admin, 'POST', "admin/askShippingAgents/{$this->order->id}", ['agents' => [$ocean->shipping_agent_id], 'cartons' => 1, 'weight_kg' => 1])->assertUnprocessable();
    }
}
