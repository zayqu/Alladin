<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Mail\PaymentProofMail;
use App\Models\Order;
use App\Models\PaymentProof;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentProofTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->withoutDefer();
        Mail::fake();
        Storage::fake('local');
        Storage::fake('public');
        $this->buyer = $this->customer('buyer@shop.test');
        $this->order = $this->order('ALL-PROOF1');
        Sanctum::actingAs($this->buyer);
    }

    private function customer(string $email): User
    {
        return User::create(['name' => 'Buyer', 'email' => $email, 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
    }

    private function order(string $number, array $changes = []): Order
    {
        return Order::create($changes + [
            'order_number' => $number, 'user_id' => $this->buyer->id, 'customer_name' => 'Buyer', 'customer_email' => 'buyer@shop.test', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Dar es Salaam', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending',
            'order_status' => 'pending_payment', 'subtotal_tzs' => 2000, 'total_tzs' => 2000, 'reserved_until' => now()->addDay(),
        ]);
    }

    private function send(array $data = ['message' => 'Sent from CRDB, ref 9912'], ?Order $order = null)
    {
        return $this->post('/api/v1/customer/sendPaymentProof/'.($order ?? $this->order)->id, $data, ['Accept' => 'application/json']);
    }

    private function admin(): void
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
    }

    public function test_a_receipt_reaches_the_owner_but_never_pays_the_order(): void
    {
        $this->send(['file' => UploadedFile::fake()->image('receipt.jpg')])->assertCreated()->assertJsonPath('payment_proof.file', 'photo')->assertDontSee('payment-proofs');
        $proof = PaymentProof::sole();
        Storage::disk('local')->assertExists($proof->file_path);
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(['pending', 'pending_payment'], [$this->order->fresh()->payment_status, $this->order->fresh()->order_status]);
        $this->assertTrue($this->order->fresh()->reserved_until->gt(now()->addDays(2)));
        Mail::assertSent(PaymentProofMail::class, fn ($mail) => $mail->forOwner && $mail->hasTo('admin@alladin.store') && count($mail->attachments()) === 1 && str_contains($mail->render(), 'can be faked'));
        $this->getJson('/api/v1/customer/getMyOrder/'.$this->order->id)->assertJsonPath('order.payment_proof.status', 'sent');

        // Money may be on its way, so the order cannot be cancelled now.
        $this->postJson("/api/v1/orders/{$this->order->id}/cancel")->assertUnprocessable();
        $this->getJson('/api/v1/admin/getPaymentProofFile/'.$proof->id)->assertForbidden();

        $this->admin();
        $this->get('/api/v1/admin/getPaymentProofFile/'.$proof->id)->assertOk()->assertHeader('content-type', 'image/jpeg')->assertHeader('x-content-type-options', 'nosniff');
        $this->getJson('/api/v1/admin/getOrder/'.$this->order->id)->assertJsonPath('payment_proofs.0.status', 'sent')->assertDontSee($proof->file_path);
        $this->getJson('/api/v1/admin/getOrders?needs=proof')->assertJsonPath('orders.total', 1);
        $this->assertContains('proofs', array_column($this->getJson('/api/v1/admin/getDashboardStats')->assertOk()->json('queue') ?? [], 'code'));

        $this->putJson('/api/v1/admin/updateOrderPaymentStatus/'.$this->order->id, ['payment_status' => 'paid'] + $this->bankMoney($this->order->total_tzs))->assertOk();
        $this->assertSame('confirmed', $proof->fresh()->status);
        Mail::assertSent(OrderConfirmationMail::class);
        $this->getJson('/api/v1/admin/getOrders?needs=proof')->assertJsonPath('orders.total', 0);
    }

    public function test_money_that_did_not_arrive_is_told_and_can_be_sent_again(): void
    {
        $this->send()->assertCreated();
        $first = PaymentProof::sole();
        $this->postJson('/api/v1/admin/rejectPaymentProof/'.$first->id, ['answer' => 'No money yet'])->assertForbidden();

        $this->admin();
        $this->postJson('/api/v1/admin/rejectPaymentProof/'.$first->id, [])->assertUnprocessable();
        $this->postJson('/api/v1/admin/rejectPaymentProof/'.$first->id, ['answer' => 'The bank shows nothing <b>yet</b>'])->assertOk();
        $this->postJson('/api/v1/admin/rejectPaymentProof/'.$first->id, ['answer' => 'Again'])->assertUnprocessable();
        Mail::assertSent(PaymentProofMail::class, fn ($mail) => ! $mail->forOwner && $mail->hasTo('buyer@shop.test') && $mail->attachments() === [] && str_contains($mail->render(), 'nothing &lt;b&gt;'));

        Sanctum::actingAs($this->buyer);
        $this->getJson('/api/v1/customer/getMyOrder/'.$this->order->id)->assertJsonPath('order.payment_proof.answer', 'The bank shows nothing <b>yet</b>');
        $this->send(['message' => 'Here is the reference 5512'])->assertCreated();
        $this->send(['message' => 'Sorry, 5513'])->assertCreated();
        $this->assertSame(['rejected', 'replaced', 'sent'], PaymentProof::orderBy('id')->pluck('status')->all());
        $this->send()->assertCreated();
        $this->send()->assertCreated();
        $this->send()->assertUnprocessable();
    }

    public function test_wrong_files_and_wrong_orders_are_refused(): void
    {
        $this->send([])->assertUnprocessable();
        $this->send(['file' => UploadedFile::fake()->createWithContent('x.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>')])->assertUnprocessable();
        // A web page that calls itself a PDF. A real upload, because the test files trust their name.
        file_put_contents($page = tempnam(sys_get_temp_dir(), 'proof'), '<html><script>alert(1)</script></html>');
        $this->send(['file' => new UploadedFile($page, 'receipt.pdf', 'application/pdf', null, true)])->assertUnprocessable();
        $this->send(['file' => UploadedFile::fake()->create('big.pdf', 6000, 'application/pdf')])->assertUnprocessable();
        $this->send(order: $this->order('ALL-PAID', ['payment_status' => 'paid', 'order_status' => 'awaiting_fulfillment']))->assertUnprocessable();
        $this->send(['file' => UploadedFile::fake()->image('r.jpg')], $this->order('ALL-CANCELLED', ['order_status' => 'cancelled']))->assertUnprocessable();

        Sanctum::actingAs($this->customer('other@shop.test'));
        $this->send()->assertNotFound();
        $this->assertSame([0, []], [PaymentProof::count(), Storage::disk('local')->allFiles()]);
        Mail::assertNothingSent();
    }
}
