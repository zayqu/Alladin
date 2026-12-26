<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DeleteCustomersBatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_selected_customers_are_deleted_but_never_an_admin(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $admin = User::firstOrFail();
        $role = DB::table('roles')->where('name', 'customer')->value('id');
        [$a, $b, $kept] = collect(['a', 'b', 'c'])->map(fn ($n) => User::create([
            'name' => $n, 'email' => "$n@x.test", 'password' => 'secret123', 'role_id' => $role, 'country_code' => '+255', 'phone' => "70000000$n",
        ]))->all();
        $a->createToken('phone');

        $this->postJson('/api/v1/admin/deleteCustomersBatch', ['customer_ids' => [$a->id]])->assertUnauthorized();
        Sanctum::actingAs($kept);
        $this->postJson('/api/v1/admin/deleteCustomersBatch', ['customer_ids' => [$a->id]])->assertForbidden();

        Sanctum::actingAs($admin);
        $this->postJson('/api/v1/admin/deleteCustomersBatch', ['customer_ids' => [$a->id, $b->id, $admin->id]])
            ->assertOk()->assertJson(['deleted_count' => 2, 'unavailable_count' => 1]);

        $this->assertSoftDeleted($a);
        $this->assertSoftDeleted($b);
        $this->assertNotSoftDeleted($kept);
        $this->assertNotSoftDeleted($admin);
        $this->assertSame(0, DB::table('personal_access_tokens')->where('tokenable_id', $a->id)->count());

        $this->deleteJson('/api/v1/admin/deleteCustomer/'.$admin->id)->assertNotFound();
        $this->assertNotSoftDeleted($admin);
        $this->deleteJson('/api/v1/admin/deleteCustomer/'.$kept->id)->assertOk();
    }
}
