<?php

namespace Tests\Feature;

use App\Mail\MessageMail;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Order;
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

class ConversationTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private User $other;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->withoutDefer();
        Mail::fake();
        Storage::fake('local');
        $this->buyer = $this->customer('buyer@shop.test');
        $this->other = $this->customer('other@shop.test');
        $this->order = Order::create([
            'order_number' => 'ALL-CHAT1', 'user_id' => $this->buyer->id, 'customer_name' => 'Buyer', 'customer_email' => 'buyer@shop.test', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Dar es Salaam', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending',
            'order_status' => 'pending_payment', 'subtotal_tzs' => 2000, 'total_tzs' => 2000,
        ]);
    }

    private function customer(string $email): User
    {
        return User::create(['name' => 'Buyer', 'email' => $email, 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
    }

    private function admin(): User
    {
        return User::where('email', 'admin@alladin.store')->firstOrFail();
    }

    private function write(User $as, string $place, array $data = [])
    {
        Sanctum::actingAs($as);

        return $this->post('/api/v1/'.($as->is($this->admin()) ? 'admin' : 'customer').'/sendMessage/'.$place, $data + ['body' => 'Hello', 'key' => uniqid('', true)], ['Accept' => 'application/json']);
    }

    private function ask(User $as, string $address)
    {
        Sanctum::actingAs($as);

        return $this->getJson('/api/v1/'.$address);
    }

    public function test_customer_and_shop_talk_about_an_order(): void
    {
        $id = $this->order->id;
        $this->ask($this->buyer, "customer/getConversation/{$id}")->assertOk()->assertJsonPath('messages', [])->assertJsonPath('order.order_number', 'ALL-CHAT1');
        $this->assertDatabaseCount('conversations', 0);

        $this->write($this->buyer, (string) $id, ['body' => 'When do you ship?'])->assertCreated()->assertJsonPath('message.mine', true);
        Mail::assertSent(MessageMail::class, fn ($m) => $m->hasTo('admin@alladin.store') && str_contains($m->render(), 'When do you ship?') && str_contains($m->render(), "/customers/messages/order-{$id}"));

        $this->ask($this->admin(), 'admin/getConversations?waiting=1')->assertJsonPath('conversations.data.0.key', "order-{$id}")->assertJsonPath('conversations.data.0.unread', 1);
        $this->ask($this->admin(), 'admin/getDashboardStats')->assertJsonFragment(['code' => 'messages', 'waiting' => 1]);
        $this->ask($this->admin(), "admin/getConversation/order-{$id}")->assertJsonPath('messages.0.mine', false)->assertJsonPath('needs_answer', true);
        $this->ask($this->admin(), 'admin/getConversations')->assertJsonPath('conversations.data.0.unread', 0);

        $this->write($this->admin(), "order-{$id}", ['body' => 'On Monday'])->assertCreated();
        Mail::assertSent(MessageMail::class, fn ($m) => $m->hasTo('buyer@shop.test') && str_contains($m->render(), "/account/messages/{$id}"));
        $this->ask($this->admin(), 'admin/getConversations?waiting=1')->assertJsonPath('conversations.data', []);

        $this->ask($this->buyer, 'customer/getUnreadMessages')->assertJsonPath('unread', 1);
        $answer = $this->ask($this->buyer, "customer/getConversation/{$id}")->assertJsonPath('messages.1.body', 'On Monday')->assertJsonMissingPath('messages.1.sender');
        $this->ask($this->buyer, 'customer/getUnreadMessages')->assertJsonPath('unread', 0);
        $this->ask($this->buyer, "customer/getConversation/{$id}?after=".$answer->json('messages.1.id'))->assertJsonPath('messages', []);
    }

    public function test_nobody_reads_or_writes_in_another_ones_conversation(): void
    {
        $id = $this->order->id;
        $this->getJson("/api/v1/customer/getConversation/{$id}")->assertUnauthorized();
        $this->postJson('/api/v1/customer/sendMessage/general', ['body' => 'Hi', 'key' => 'a'])->assertUnauthorized();
        $this->write($this->buyer, (string) $id, ['body' => null, 'file' => UploadedFile::fake()->image('chair.jpg')])->assertCreated()->assertJsonPath('message.file', 'photo')->assertDontSee('messages/');
        $message = Message::sole();

        $this->ask($this->other, "customer/getConversation/{$id}")->assertNotFound();
        $this->ask($this->other, "customer/getMessageFile/{$message->id}")->assertNotFound();
        $this->write($this->other, (string) $id)->assertNotFound();
        $this->ask($this->other, "admin/getMessageFile/{$message->id}")->assertForbidden();
        $this->ask($this->buyer, "customer/getMessageFile/{$message->id}")->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->ask($this->admin(), "admin/getMessageFile/{$message->id}")->assertOk();
        $this->ask($this->admin(), 'admin/getConversation/customer-'.$this->admin()->id)->assertNotFound();
    }

    public function test_trying_again_writes_once_and_a_row_of_messages_sends_one_email(): void
    {
        $this->write($this->buyer, 'general', ['key' => 'same'])->assertCreated();
        $this->write($this->buyer, 'general', ['key' => 'same'])->assertCreated();
        $this->assertDatabaseCount('messages', 1);
        $this->write($this->buyer, 'general')->assertCreated();
        $this->write($this->buyer, 'general')->assertCreated();
        Mail::assertSentCount(1);
        $this->assertSame(1, Conversation::count());

        $this->travel(2)->hours();
        $this->write($this->buyer, 'general')->assertCreated();
        Mail::assertSentCount(2);

        // Nothing to answer: off the waiting list, and back with the next message.
        Sanctum::actingAs($this->admin());
        $this->postJson('/api/v1/admin/closeConversation/customer-'.$this->buyer->id)->assertOk();
        $this->assertFalse(Conversation::sole()->needs_answer);
        $this->write($this->buyer, 'general')->assertCreated();
        $this->assertTrue(Conversation::sole()->needs_answer);
    }

    public function test_empty_messages_and_wrong_files_are_refused(): void
    {
        $this->write($this->buyer, 'general', ['body' => ''])->assertUnprocessable();
        $this->write($this->buyer, 'general', ['body' => '   '])->assertUnprocessable();
        $this->write($this->buyer, 'general', ['file' => UploadedFile::fake()->create('run.php', 5, 'text/x-php')])->assertUnprocessable();
        $this->write($this->buyer, 'general', ['file' => UploadedFile::fake()->create('big.pdf', 6000, 'application/pdf')])->assertUnprocessable();
        $this->assertDatabaseCount('conversations', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_older_messages_come_in_parts(): void
    {
        $this->write($this->buyer, 'general')->assertCreated();
        $talk = Conversation::sole();
        foreach (range(1, 45) as $n) {
            $talk->messages()->create(['from_staff' => false, 'sender_id' => $this->buyer->id, 'body' => "M{$n}", 'client_key' => "k{$n}"]);
        }
        $first = $this->ask($this->buyer, 'customer/getConversation/general')->assertJsonCount(40, 'messages')->assertJsonPath('more', true);
        $this->ask($this->buyer, 'customer/getConversation/general?before='.$first->json('messages.0.id'))->assertJsonCount(6, 'messages')->assertJsonPath('more', false);
    }

    public function test_messages_go_with_the_account(): void
    {
        $this->write($this->buyer, 'general', ['file' => UploadedFile::fake()->image('chair.jpg')])->assertCreated();
        $this->assertCount(1, Storage::disk('local')->allFiles());
        Sanctum::actingAs($this->buyer);
        $this->postJson('/api/v1/customer/deleteAccount', ['password' => 'secret123'])->assertOk();
        $this->assertDatabaseCount('messages', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }
}
