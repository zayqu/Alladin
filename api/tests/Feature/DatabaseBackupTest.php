<?php

namespace Tests\Feature;

use App\Models\StoreSetting;
use App\Models\User;
use App\Services\DatabaseBackup;
use App\Support\LockedFile;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DatabaseBackupTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'four words on paper';

    private string $dir;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->dir = sys_get_temp_dir().'/alladin-backup-test-'.bin2hex(random_bytes(4));
        config(['backup.dir' => $this->dir]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->dir);
        parent::tearDown();
    }

    private function admin(): User
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $admin->update(['password' => 'my-own-sign-in']);
        Sanctum::actingAs($admin);

        return $admin;
    }

    public function test_only_an_administrator_with_the_right_password_sets_it_up_and_downloads(): void
    {
        $this->artisan('backup:make')->expectsOutput('No backup password yet')->assertSuccessful();
        $manager = User::factory()->create(['role_id' => DB::table('roles')->where('name', 'manager')->value('id')]);
        Sanctum::actingAs($manager);
        $this->getJson('/api/v1/admin/getBackups')->assertForbidden();

        $this->admin();
        $this->getJson('/api/v1/admin/getBackups')->assertOk()->assertJsonPath('set_up', false)->assertJsonPath('attention', true);
        $this->assertContains('backup', array_column($this->getJson('/api/v1/admin/getDashboardStats')->json('queue'), 'code'));
        $set = fn (array $more = []) => $this->postJson('/api/v1/admin/setBackupPassword', $more + ['password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD, 'my_password' => 'my-own-sign-in']);
        $set(['my_password' => 'wrong'])->assertStatus(422);
        $set(['password' => 'short', 'password_confirmation' => 'short'])->assertStatus(422);
        $name = $set()->assertOk()->assertJsonPath('attention', false)->json('backups.0.name');

        $this->getJson('/api/v1/admin/getStoreSettings')->assertOk()->assertJsonMissingPath('settings.backup_lock')->assertJsonMissingPath('settings.backup_key');
        $this->get("/api/v1/admin/downloadBackup/$name")->assertOk()->assertDownload($name);
        $this->getJson('/api/v1/admin/downloadBackup/..%2F.env')->assertNotFound();
        $this->getJson('/api/v1/admin/downloadBackup/alladin-1.backup')->assertNotFound();
        $this->assertSame('0600', substr(sprintf('%o', fileperms("$this->dir/$name")), -4));
        Sanctum::actingAs($manager);
        $this->getJson("/api/v1/admin/downloadBackup/$name")->assertForbidden();
    }

    public function test_the_backup_builds_the_same_database_and_nothing_else_opens_it(): void
    {
        $tricky = "O'Brien \\ \"x\"; -- 椅子 🎉\nline two";
        DB::table('categories')->insert(['id' => 0 + 7, 'name' => $tricky, 'slug' => 'c', 'is_active' => true]);
        StoreSetting::current()->forceFill(['backup_lock' => ($l = LockedFile::lockFor(self::PASSWORD))['lock'], 'backup_key' => $l['key']])->save();
        $file = $this->dir.'/'.app(DatabaseBackup::class)->make();
        $this->assertStringNotContainsString('Brien', file_get_contents($file));

        LockedFile::open($file, self::PASSWORD, "$this->dir/out.sql");
        $new = new \PDO('sqlite::memory:');
        $new->exec(file_get_contents("$this->dir/out.sql"));
        $this->assertSame($tricky, $new->query('SELECT name FROM categories WHERE id = 7')->fetchColumn());
        foreach (['users', 'roles', 'store_settings', 'migrations'] as $table) {
            $this->assertSame(DB::table($table)->count(), (int) $new->query("SELECT COUNT(*) FROM $table")->fetchColumn(), $table);
        }

        $refused = function (string $path, string $password): string {
            try {
                LockedFile::open($path, $password, "$this->dir/no.sql");
            } catch (\RuntimeException $e) {
                $this->assertFileDoesNotExist("$this->dir/no.sql");

                return $e->getMessage();
            }
            $this->fail('It was opened');
        };
        $this->assertSame('Wrong password.', $refused($file, 'something else entirely'));
        file_put_contents("$this->dir/cut", substr(file_get_contents($file), 0, -40));
        $this->assertStringContainsString('damaged', $refused("$this->dir/cut", self::PASSWORD));
    }

    public function test_seven_are_kept_and_a_failure_is_told(): void
    {
        StoreSetting::current()->forceFill(['backup_lock' => ($l = LockedFile::lockFor(self::PASSWORD))['lock'], 'backup_key' => $l['key']])->save();
        foreach (range(1, 9) as $day) {
            $this->travel(1)->days();
            $this->artisan('backup:make')->assertSuccessful();
        }
        $this->assertCount(7, DatabaseBackup::all());

        config(['backup.dir' => '/proc/no-such-place']);
        $this->artisan('backup:make')->assertFailed();
        $this->assertStringContainsString('could not be made', app('mailer')->getSymfonyTransport()->messages()->last()->toString());
    }
}
