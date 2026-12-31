<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Models\User;
use App\Support\PanelRoles;
use App\Support\PhoneNumber;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function adminSignin(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email',
                'password' => 'required|string',
            ]);

            $row = DB::table('users')
                ->join('roles', 'users.role_id', '=', 'roles.id')
                ->where('users.email', $request->email)
                ->whereNull('users.deleted_at')
                ->whereNull('roles.deleted_at')
                ->leftJoin('shipping_agents as a', 'a.id', '=', 'users.shipping_agent_id')
                ->where(fn ($q) => $q->whereIn('roles.name', PanelRoles::NAMES)
                    ->orWhere(fn ($agent) => $agent->where('roles.name', PanelRoles::AGENT)->where('a.is_active', true)->whereNull('a.deleted_at')))
                ->select('users.*', 'roles.name as role_name')
                ->first();

            if (! $row || ! Hash::check($request->password, $row->password)) {
                return response()->json([
                    'error' => 'Wrong email or password',
                ], 401);
            }

            $user = User::find($row->id);
            $token = $user->createToken('alladin-admin')->plainTextToken;

            return response()->json([
                'message' => 'Signed in successfully',
                'user' => $user->toArray() + ['is_agent' => $row->role_name === PanelRoles::AGENT],
                'token' => $token,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first(), 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('Error during admin login: '.$e->getMessage());

            return response()->json([
                'error' => 'Error during login',
            ], 500);
        }
    }

    public function signinCustomer(Request $request)
    {
        try {
            $data = $request->validate([
                'email' => 'nullable|email',
                'country_code' => 'nullable|string|max:16',
                'phone' => 'nullable|string|max:32',
                'password' => 'required|string',
            ]);

            if (empty($data['email']) && (empty($data['phone']) || empty($data['country_code'] ?? null))) {
                return response()->json([
                    'error' => 'Provide email or country code + phone.',
                ], 422);
            }

            if (! empty($data['country_code']) && ! empty($data['phone'])) {
                $phone = PhoneNumber::pair($data['country_code'], $data['phone']);
                $data['country_code'] = $phone['country_code'];
                $data['phone'] = $phone['phone'];
            }

            $query = DB::table('users')
                ->join('roles', 'users.role_id', '=', 'roles.id')
                ->whereNull('users.deleted_at')
                ->whereNull('roles.deleted_at')
                ->where('roles.name', 'customer')
                ->select('users.*');

            if (! empty($data['email'])) {
                $query->where('users.email', $data['email']);
            } else {
                $query->where('users.country_code', $data['country_code'])
                    ->where('users.phone', $data['phone']);
            }

            $row = $query->first();

            if (! $row) {
                return response()->json([
                    'error' => empty($data['email'])
                        ? 'No account found for this phone number. Create an account or check the number.'
                        : 'No account found for this email. Create an account or check the address.',
                ], 404);
            }

            if (! Hash::check($request->password, $row->password)) {
                return response()->json([
                    'error' => 'Incorrect password. Try again or contact support if you forgot it.',
                ], 401);
            }

            $user = User::find($row->id);
            $token = $user->createToken('alladin-customer')->plainTextToken;

            return response()->json([
                'message' => 'Signed in successfully',
                'user' => $user,
                'token' => $token,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first(), 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('Error during customer login: '.$e->getMessage());

            return response()->json([
                'error' => 'Error during login',
            ], 500);
        }
    }

    public function signupCustomer(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'email' => 'required|email|max:191',
                'password' => 'required|string|min:6',
                'country_code' => 'required|string|max:16',
                'phone' => 'required|string|max:32',
                'privacy_policy_accepted' => 'sometimes|boolean',
            ]);

            $policyVersion = StoreSetting::privacyPolicyVersion();
            $policyAccepted = (bool) ($data['privacy_policy_accepted'] ?? false);

            if ($policyVersion > 0 && ! $policyAccepted) {
                return response()->json([
                    'error' => 'You must read and accept the privacy policy to create an account.',
                    'code' => 'privacy_policy_required',
                ], 422);
            }

            $phone = PhoneNumber::pair($data['country_code'], $data['phone']);
            $data['country_code'] = $phone['country_code'];
            $data['phone'] = $phone['phone'];

            if ($data['phone'] === '') {
                return response()->json([
                    'error' => 'Enter a valid phone number.',
                ], 422);
            }

            $customerRoleId = DB::table('roles')
                ->where('name', 'customer')
                ->whereNull('deleted_at')
                ->value('id');

            if (! $customerRoleId) {
                return response()->json([
                    'error' => 'Roles not initialized',
                ], 500);
            }

            $existing = User::where('country_code', $data['country_code'])
                ->where('phone', $data['phone'])
                ->whereNull('deleted_at')
                ->first();

            if ($existing) {
                if (Hash::check($data['password'], $existing->password)) {
                    if ($policyVersion > 0 && $policyAccepted && (int) $existing->privacy_policy_accepted_version < $policyVersion) {
                        $existing->forceFill([
                            'privacy_policy_accepted_version' => $policyVersion,
                            'privacy_policy_accepted_at' => now(),
                        ])->save();
                    }

                    $token = $existing->createToken('alladin-customer')->plainTextToken;

                    return response()->json([
                        'message' => 'Signed in successfully',
                        'user' => $existing,
                        'token' => $token,
                    ], 200);
                }

                return response()->json([
                    'error' => 'An account with this phone already exists. Sign in with your password instead.',
                ], 409);
            }

            if (User::where('email', $data['email'])->exists()) {
                return response()->json([
                    'error' => 'An account with this email already exists. Sign in or use a different email.',
                ], 409);
            }

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role_id' => $customerRoleId,
                'country_code' => $data['country_code'],
                'phone' => $data['phone'],
                'privacy_policy_accepted_version' => $policyAccepted ? max($policyVersion, 0) : 0,
                'privacy_policy_accepted_at' => $policyAccepted ? now() : null,
            ]);

            $token = $user->createToken('alladin-customer')->plainTextToken;

            return response()->json([
                'message' => 'Account created',
                'user' => $user,
                'token' => $token,
            ], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('Error during signup: '.$e->getMessage());

            return response()->json([
                'error' => 'Error creating account',
            ], 500);
        }
    }

    public function me(Request $request)
    {
        try {
            $user = Auth::user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $row = DB::table('users')
                ->join('roles', 'users.role_id', '=', 'roles.id')
                ->where('users.id', $user->id)
                ->whereNull('users.deleted_at')
                ->whereNull('roles.deleted_at')
                ->select('users.*', 'roles.name as role_name', 'roles.label as role_label')
                ->first();
            unset($row->password, $row->remember_token);

            return response()->json([
                'user' => $row,
                'message' => 'User fetched successfully',
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching me: '.$e->getMessage());

            return response()->json([
                'error' => 'Error fetching user',
            ], 500);
        }
    }

    /** Revoke the current Sanctum token (admin panel). */
    public function adminLogout(Request $request)
    {
        $user = $request->user();
        $user?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out'], 200);
    }

    /** PUT /admin/changeMyPassword — current panel user updates their own password. */
    public function changeMyPassword(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $isPanelUser = DB::table('roles')
                ->where('id', $user->role_id)
                ->whereNull('deleted_at')
                ->whereIn('name', PanelRoles::NAMES)
                ->exists();

            if (! $isPanelUser) {
                return response()->json(['error' => 'Not authorized'], 403);
            }

            $data = $request->validate([
                'current_password' => 'required|string',
                'new_password' => 'required|string|min:8|confirmed',
            ]);

            if (! Hash::check($data['current_password'], $user->password)) {
                return response()->json(['error' => 'Current password is incorrect'], 422);
            }

            $user->password = $data['new_password'];
            $user->save();
            $user->signOutOtherDevices();

            return response()->json(['message' => 'Password changed successfully'], 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('changeMyPassword: '.$e->getMessage());

            return response()->json(['error' => 'Could not change password'], 500);
        }
    }

    /**
     * POST /forgotPassword — emails a reset link for the account (customer or admin) with this email.
     * Always answers the same way, whether or not the email matches an account, so this can't be used
     * to check which emails are registered.
     */
    public function forgotPassword(Request $request)
    {
        $generic = ['message' => 'If that email has an account, a reset link is on its way.'];

        try {
            $data = $request->validate([
                'email' => 'required|email',
            ]);

            // If outgoing mail isn't configured with real SMTP, fall back to the server's own
            // sendmail so the link still goes out — the same trick already used for rate-change alerts.
            if (config('mail.default') === 'log') {
                config(['mail.default' => 'sendmail']);
            }

            Password::sendResetLink(['email' => $data['email']]);

            return response()->json($generic, 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('forgotPassword: '.$e->getMessage());

            // Still the generic message: a mail hiccup shouldn't tell a visitor whether the email exists.
            return response()->json($generic, 200);
        }
    }

    /** POST /resetPassword — completes a reset started from the emailed link. */
    public function resetPassword(Request $request)
    {
        try {
            $data = $request->validate([
                'email' => 'required|email',
                'token' => 'required|string',
                'password' => 'required|string|min:6|confirmed',
            ]);

            $status = Password::reset($data, function ($user, $password) {
                $user->forceFill(['password' => $password])->save();
                // Proves ownership of the account, but any device signed in before this must sign in again.
                $user->tokens()->delete();
            });

            if ($status === Password::PASSWORD_RESET) {
                return response()->json(['message' => 'Password updated. You can sign in now.'], 200);
            }

            return response()->json([
                'error' => $status === Password::INVALID_USER
                    ? 'We could not find an account for that email.'
                    : 'This reset link is invalid or has expired. Request a new one.',
            ], 422);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('resetPassword: '.$e->getMessage());

            return response()->json(['error' => 'Could not reset the password'], 500);
        }
    }
}
