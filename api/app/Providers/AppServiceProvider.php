<?php

namespace App\Providers;

use App\Support\ErrorAlert;
use App\Support\SignInLimits;
use App\Support\Words;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        SignInLimits::register();
        Event::listen(MessageLogged::class, ErrorAlert::note(...));

        // Sends the "forgot password" email to the web app's own reset page instead of a Laravel route,
        // since there is no server-rendered page here to send it to.
        ResetPassword::toMailUsing(function ($notifiable, string $token) {
            $url = rtrim(config('app.storefront_url'), '/').'/auth/reset-password'
                .'?token='.$token.'&email='.urlencode($notifiable->getEmailForPasswordReset());

            return (new MailMessage)
                ->subject(Words::say('Reset your Alladin password'))
                ->greeting(Words::say('Reset your password'))
                ->line(Words::say('We received a request to reset the password for your Alladin account.'))
                ->action(Words::say('Reset password'), $url)
                ->line(Words::say('This link expires in 60 minutes. If you did not request this, you do not need to do anything. Your password is still safe.'))
                ->salutation('Alladin');
        });
    }
}
