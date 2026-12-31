<?php

namespace Tests\Feature;

use App\Mail\HandoverMail;
use App\Mail\MessageMail;
use App\Mail\OrderConfirmationMail;
use App\Mail\OwnerOrderMail;
use App\Mail\PaymentProofMail;
use App\Mail\QuoteMail;
use App\Mail\ReviewMail;
use App\Mail\ShippingQuoteMail;
use App\Models\Conversation;
use App\Models\Order;
use App\Models\PaymentProof;
use App\Models\PushDevice;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\ShippingQuote;
use App\Models\User;
use App\Services\CustomerNotices;
use App\Services\OrderMailer;
use App\Support\Words;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LanguageTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->withoutDefer();
        Http::fake(['exp.host/*' => Http::response(['data' => [['status' => 'ok']]])]);
        $this->buyer = User::create(['name' => 'Amina', 'email' => 'buyer@shop.test', 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
        $this->order = Order::create([
            'order_number' => 'ALL-LANG1', 'user_id' => $this->buyer->id, 'customer_name' => 'Amina', 'customer_email' => 'buyer@shop.test', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Lyon', 'shipping_country' => 'France', 'shipping_by' => 'alladin', 'payment_method' => 'manual_transfer',
            'payment_status' => 'paid', 'order_status' => 'awaiting_fulfillment', 'subtotal_tzs' => 2000, 'total_tzs' => 2000,
        ]);
        $this->order->items()->create(['product_name' => 'Gold chair', 'sku' => '', 'quantity' => 2, 'unit_price_tzs' => 1000, 'line_total_tzs' => 2000]);
    }

    private static function list(string $code): array
    {
        return json_decode(file_get_contents(lang_path("{$code}.json")), true);
    }

    public function test_the_language_is_kept_with_the_account(): void
    {
        Sanctum::actingAs($this->buyer->fresh());
        $this->getJson('/api/v1/me', ['X-Language' => 'fr'])->assertOk();
        $this->assertSame('fr', $this->buyer->fresh()->language);
        $this->getJson('/api/v1/me', ['X-Language' => 'xx'])->assertOk();
        $this->getJson('/api/v1/me')->assertOk();
        $this->assertSame('fr', $this->buyer->fresh()->language);
    }

    public function test_each_sentence_is_there_in_each_language_with_its_changing_parts(): void
    {
        $code = '';
        foreach ([...glob(resource_path('views/emails/*.php')), ...glob(app_path('Mail/*.php')), app_path('Providers/AppServiceProvider.php')] as $file) {
            $code .= file_get_contents($file);
        }
        // Everything between quotes in Words::say(…), also both sides of a choice.
        preg_match_all('/Words::say(\((?:[^()\']|\'(?:[^\'\\\\]|\\\\.)*\'|(?1))*\))/u', $code, $calls);
        preg_match_all('/\'((?:[^\'\\\\]|\\\\.)*)\'/u', implode("\n", $calls[1]), $texts);
        $sentences = collect($texts[1])->unique()->reject(fn ($text) => mb_strlen(trim($text, ' ,.')) < 3 || in_array($text, ['express', 'own_agent', 'pdf', 'TZS ', 'j M Y'], true));
        $this->assertGreaterThan(80, $sentences->count());

        $holes = fn (string $text) => collect(preg_match_all('/\{\d\}|:\w+/', $text, $m) ? $m[0] : [])->sort()->values()->all();
        foreach (array_diff(Words::LANGUAGES, ['en']) as $language) {
            $list = self::list($language);
            $this->assertSame([], $sentences->reject(fn ($text) => isset($list[$text]))->values()->all(), $language);
            foreach ($list as $english => $said) {
                $this->assertSame($holes($english), $holes($said), "{$language}: {$english}");
            }
            // The shop and the server say the same thing with the same words.
            $shop = base_path("../shared/i18n/{$language}.json");
            if (is_file($shop)) {
                $this->assertSame([], array_diff_assoc(array_intersect_key($list, $words = json_decode(file_get_contents($shop), true)), $words), $language);
            }
        }
    }

    public function test_every_email_to_a_customer_is_in_that_language(): void
    {
        $asked = QuoteRequest::create(['user_id' => $this->buyer->id, 'what' => 'Gold chair', 'quantity' => 200, 'unit' => 'pieces', 'deliver_country' => 'France', 'deliver_city' => 'Lyon', 'client_key' => 'k1']);
        $quote = Quote::create(['quote_request_id' => $asked->id, 'number' => 1001, 'version' => 1, 'title' => 'Chair A', 'quantity' => 200, 'unit_price' => 50000, 'currency_code' => 'TZS', 'unit_price_tzs' => 50000, 'valid_until' => '2027-02-15', 'status' => 'offered']);
        $shipping = ShippingQuote::create(['order_id' => $this->order->id, 'amount_tzs' => 90000, 'valid_until' => '2027-02-15', 'status' => 'offered', 'reference' => 'S-1']);
        $proof = PaymentProof::create(['order_id' => $this->order->id, 'user_id' => $this->buyer->id, 'message' => 'sent', 'status' => 'rejected', 'answer' => 'A note']);
        $chat = Conversation::create(['user_id' => $this->buyer->id, 'order_id' => $this->order->id, 'topic' => 'order-'.$this->order->id]);
        $message = $chat->messages()->create(['from_staff' => true, 'body' => 'Our own words', 'client_key' => 'k1']);

        $mails = [
            [fn () => new OrderConfirmationMail($this->order, 'TZS', 'TZS', 'Account 123'), 'Facture de votre commande Alladin ALL-LANG1', 'Merci, Amina'],
            [fn () => new OrderConfirmationMail($this->order, 'TZS', 'TZS'), 'Votre commande Alladin ALL-LANG1 est confirmée', 'Nous avons reçu votre paiement'],
            [fn () => new ShippingQuoteMail($shipping->fresh()), 'Prix du transport de votre commande Alladin ALL-LANG1', '15 févr. 2027'],
            [fn () => new QuoteMail($asked->fresh(), $quote->fresh()), 'Votre prix pour Gold chair', 'TZS 50,000'],
            [fn () => new HandoverMail($this->order), 'Photos et documents de votre commande Alladin ALL-LANG1', 'Bonjour Amina'],
            [fn () => new ReviewMail($this->order), 'Comment s’est passée votre commande Alladin ALL-LANG1', 'est arrivée'],
            [fn () => new PaymentProofMail($proof->fresh()), 'Nous n’avons pas trouvé votre paiement pour la commande ALL-LANG1', 'TZS 2,000'],
            [fn () => new MessageMail($message->fresh()), 'à propos de la commande ALL-LANG1', 'Our own words'],
        ];
        foreach ($mails as [$make, $subject, $inside]) {
            $mail = $make()->locale('fr');
            $html = html_entity_decode($mail->render(), ENT_QUOTES);
            $this->assertStringContainsString($inside, $html, $subject);
            $this->assertStringContainsString('<html lang="fr">', $html);
            // No English sentence of ours is left, and no empty hole.
            $text = trim(preg_replace('/\s+/', ' ', strip_tags(preg_replace('/<title>.*?<\/title>/s', '', $html))));
            foreach (self::list('fr') as $english => $said) {
                if (mb_strlen($english) > 14 && $said !== $english && ! str_contains($english, '{')) {
                    $this->assertStringNotContainsString($english, $text, $subject);
                }
            }
            $this->assertDoesNotMatchRegularExpression('/\{\d\}/', $text);
            $sent = null;
            Mail::to('buyer@shop.test')->locale('fr')->send($make()->withSymfonyMessage(function ($m) use (&$sent) {
                $sent = $m->getSubject();
            }));
            $this->assertStringContainsString($subject, $sent);
        }
        // The next email, without a language, is English again.
        $this->assertStringContainsString('Hello Amina!', (new HandoverMail($this->order))->render());
    }

    public function test_the_customer_gets_the_own_language_and_the_team_gets_english(): void
    {
        $this->buyer->forceFill(['language' => 'sw'])->save();
        Mail::fake();
        OrderMailer::queue($this->order->id, OrderMailer::RECEIPT);
        OrderMailer::queue($this->order->id, OrderMailer::OWNER_PAID);
        Mail::assertSent(OrderConfirmationMail::class, fn ($mail) => $mail->locale === 'sw');
        Mail::assertSent(OwnerOrderMail::class, fn ($mail) => $mail->locale === 'en');
    }

    public function test_a_phone_notification_and_the_password_email_follow_the_account(): void
    {
        $this->buyer->forceFill(['language' => 'es'])->save();
        PushDevice::create(['user_id' => $this->buyer->id, 'token' => 'ExponentPushToken[abc]', 'platform' => 'android']);
        CustomerNotices::paid($this->order);
        Http::assertSent(fn ($request) => $request[0]['title'] === 'Pago recibido' && $request[0]['body'] === 'Estamos preparando tu pedido ahora.');
        // In the list it stays English: the shop and the app translate what they show.
        $this->assertDatabaseHas('customer_notices', ['title' => 'Payment received']);

        $this->assertSame('Solicitud cerrada: Gold chair', Words::known('Request closed: Gold chair', 'es'));
        $this->assertSame('Our own words', Words::known('Our own words', 'es'));
        $this->assertSame('Payment received', Words::known('Payment received', null));

        Notification::fake();
        $this->postJson('/api/v1/forgotPassword', ['email' => 'buyer@shop.test'])->assertOk();
        Notification::assertSentTo($this->buyer, ResetPassword::class, function ($notice) {
            app()->setLocale($this->buyer->preferredLocale());
            $mail = $notice->toMail($this->buyer);

            return $mail->subject === 'Restablece tu contraseña de Alladin' && str_contains((string) $mail->render(), 'Todos los derechos reservados.');
        });
    }
}
