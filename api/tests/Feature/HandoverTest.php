<?php

namespace Tests\Feature;

use App\Mail\HandoverMail;
use App\Models\HandoverFile;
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

class HandoverTest extends TestCase
{
    use RefreshDatabase;

    private function customer(string $name): User
    {
        return User::create(['name' => $name, 'email' => "{$name}@x.test", 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
    }

    public function test_proof_is_kept_with_the_order_and_only_its_customer_can_open_it(): void
    {
        Mail::fake();
        Storage::fake('local');
        $this->withoutDefer();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        [$asha, $juma] = [$this->customer('asha'), $this->customer('juma')];
        $order = Order::create(['order_number' => 'ALL-HAND1', 'user_id' => $asha->id, 'customer_name' => 'Asha', 'customer_phone' => '1', 'customer_email' => $asha->email, 'shipping_address_line1' => 'x', 'shipping_city' => 'Guangzhou',
            'shipping_by' => 'own_agent', 'agent_name' => 'Ali Cargo', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending', 'order_status' => 'pending_payment', 'subtotal_tzs' => 1, 'total_tzs' => 1]);
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $add = fn (array $files) => $this->post("/api/v1/admin/addHandoverFiles/{$order->id}", ['files' => $files, 'note' => 'Signed, 4 cartons'], ['Accept' => 'application/json']);
        $pdf = fn () => UploadedFile::fake()->createWithContent('receipt.pdf', "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");

        Sanctum::actingAs($admin);
        $add([UploadedFile::fake()->image('cartons.jpg')])->assertStatus(422);
        $order->update(['payment_status' => 'paid', 'order_status' => 'shipped']);
        $add([UploadedFile::fake()->create('run.php', 5, 'text/x-php')])->assertStatus(422);
        // One broken photo: nothing is kept, not even the good one.
        $add([UploadedFile::fake()->image('ok.jpg'), UploadedFile::fake()->createWithContent('bad.jpg', "\xFF\xD8\xFFnothing")])->assertStatus(422);
        $this->assertSame([0, []], [HandoverFile::count(), Storage::disk('local')->allFiles()]);

        $files = $add([UploadedFile::fake()->image('cartons.jpg'), $pdf()])->assertCreated()->json('handover');
        $this->assertSame(['photo', 'pdf'], array_column($files, 'file'));
        $this->assertStringNotContainsString('handover/', json_encode($files));
        Mail::assertSent(HandoverMail::class, fn ($mail) => $mail->hasTo('asha@x.test') && str_contains($mail->render(), 'Ali Cargo'));
        $this->get("/api/v1/admin/getHandoverFile/{$files[0]['id']}")->assertOk()->assertHeader('Content-Type', 'image/jpeg');

        Sanctum::actingAs($asha);
        $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertOk()->assertJsonCount(2, 'handover')->assertJsonPath('activities.0.type', 'handover');
        $this->get("/api/v1/customer/getHandoverFile/{$files[1]['id']}")->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertSame(1, DB::table('customer_notices')->where('user_id', $asha->id)->count());
        $this->postJson("/api/v1/admin/addHandoverFiles/{$order->id}")->assertForbidden();
        Sanctum::actingAs($juma);
        $this->getJson("/api/v1/customer/getHandoverFile/{$files[0]['id']}")->assertNotFound();

        // Taken away from the page, but still kept as evidence.
        Sanctum::actingAs($admin);
        $this->postJson("/api/v1/admin/removeHandoverFile/{$files[0]['id']}")->assertOk()->assertJsonCount(1, 'handover');
        $this->assertCount(2, Storage::disk('local')->allFiles());
        Sanctum::actingAs($asha);
        $this->getJson("/api/v1/customer/getHandoverFile/{$files[0]['id']}")->assertNotFound();
    }
}
