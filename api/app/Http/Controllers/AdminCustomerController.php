<?php

namespace App\Http\Controllers;

use App\Models\User;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminCustomerController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // GET /admin/getCustomers
    // ─────────────────────────────────────────────────────────────────────────
    public function getCustomers(Request $request)
    {
        try {
            $query = DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->leftJoin('customer_groups as cg', 'u.customer_group_id', '=', 'cg.id')
                ->where('r.name', 'customer')
                ->whereNull('u.deleted_at')
                ->select(
                    'u.id',
                    'u.name',
                    'u.email',
                    'u.country_code',
                    'u.phone',
                    'u.customer_group_id',
                    'u.created_at',
                    'r.name as role_name',
                    'r.label as role_label',
                    'cg.name as customer_group_name',
                    'cg.slug as customer_group_slug'
                );

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('u.name', 'like', $s)
                        ->orWhere('u.email', 'like', $s)
                        ->orWhere('u.phone', 'like', $s);
                });
            }

            $customers = $query->orderByDesc('u.created_at')->paginate($request->per_page ?? 20);

            return response()->json([
                'message' => 'Customers fetched successfully',
                'customers' => $customers,
            ], 200);
        } catch (Exception $e) {
            Log::error('getCustomers: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching customers'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /admin/getCustomer/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function getCustomer(int $id)
    {
        try {
            $customer = DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->leftJoin('customer_groups as cg', 'u.customer_group_id', '=', 'cg.id')
                ->where('u.id', $id)
                ->whereNull('u.deleted_at')
                ->select(
                    'u.*',
                    'r.name as role_name',
                    'r.label as role_label',
                    'cg.name as customer_group_name',
                    'cg.slug as customer_group_slug'
                )
                ->first();

            if (! $customer) {
                return response()->json(['error' => 'Customer not found'], 404);
            }

            $orders = DB::table('orders')
                ->where('user_id', $id)
                ->whereNull('deleted_at')
                ->orderByDesc('created_at')
                ->get();

            $orderCount = count($orders);
            $totalSpent = $orders->sum('total_tzs');

            return response()->json([
                'message' => 'Customer fetched successfully',
                'customer' => $customer,
                'orders' => $orders,
                'order_count' => $orderCount,
                'total_spent_tzs' => $totalSpent,
            ], 200);
        } catch (Exception $e) {
            Log::error('getCustomer: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching customer'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /admin/deleteCustomer/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function deleteCustomer(int $id)
    {
        try {
            if ($this->deleteCustomers([$id]) === 0) {
                return response()->json(['error' => 'Customer not found'], 404);
            }

            return response()->json(['message' => 'Customer deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('deleteCustomer: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting customer'], 500);
        }
    }

    public function deleteCustomersBatch(Request $request)
    {
        $data = $request->validate([
            'customer_ids' => 'required|array|list|max:500',
            'customer_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = $this->deleteCustomers($data['customer_ids']);

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['customer_ids']) - $deleted,
        ]);
    }

    /** Only customer accounts: the right to delete customers must never remove an admin or staff account. */
    private function deleteCustomers(array $ids): int
    {
        $customers = User::query()->whereKey($ids)
            ->whereIn('role_id', DB::table('roles')->where('name', 'customer')->select('id'))
            ->pluck('id');

        return DB::transaction(function () use ($customers) {
            DB::table('personal_access_tokens')->where('tokenable_type', (new User)->getMorphClass())->whereIn('tokenable_id', $customers)->delete();

            return User::query()->whereKey($customers)->delete();
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /admin/addCustomer
    // ─────────────────────────────────────────────────────────────────────────
    public function addCustomer(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'email' => 'nullable|email|max:191',
                'password' => 'required|string|min:6',
                'country_code' => 'required|string|max:16',
                'phone' => 'required|string|max:32',
                'customer_group_id' => 'nullable|integer|exists:customer_groups,id',
            ]);

            $customerRoleId = DB::table('roles')
                ->where('name', 'customer')
                ->whereNull('deleted_at')
                ->value('id');

            if (! $customerRoleId) {
                return response()->json(['error' => 'Roles not initialized'], 500);
            }

            $phoneTaken = User::where('country_code', $data['country_code'])
                ->where('phone', $data['phone'])
                ->exists();

            if ($phoneTaken) {
                return response()->json(['error' => 'Account with this phone already exists'], 409);
            }

            $email = $data['email'] ?? null;
            if (! $email) {
                $digits = preg_replace('/\D+/', '', ($data['country_code'] ?? '').($data['phone'] ?? ''));
                $email = 'u'.$digits.'@customers.alladin';
                $n = 0;
                while (User::where('email', $email)->exists()) {
                    $n++;
                    $email = 'u'.$digits.'_'.$n.'@customers.alladin';
                    if ($n > 50) {
                        $email = uniqid('u_', true).'@customers.alladin';
                        break;
                    }
                }
            } elseif (User::where('email', $email)->exists()) {
                return response()->json(['error' => 'User with this email already exists'], 409);
            }

            $user = User::create([
                'name' => $data['name'],
                'email' => $email,
                'password' => $data['password'],
                'role_id' => $customerRoleId,
                'customer_group_id' => $data['customer_group_id'] ?? null,
                'country_code' => $data['country_code'],
                'phone' => $data['phone'],
            ]);

            return response()->json([
                'message' => 'Customer created',
                'customer' => $user,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addCustomer: '.$e->getMessage());

            return response()->json(['error' => 'Error creating customer'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /admin/updateCustomer/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function updateCustomer(Request $request, int $id)
    {
        try {
            $user = User::find($id);
            if (! $user) {
                return response()->json(['error' => 'Customer not found'], 404);
            }

            $roleName = DB::table('roles')->where('id', $user->role_id)->value('name');
            if ($roleName !== 'customer') {
                return response()->json(['error' => 'Not a customer account'], 422);
            }

            $data = $request->validate([
                'name' => 'required|string|max:191',
                'email' => ['required', 'email', 'max:191', Rule::unique('users', 'email')->ignore($id)],
                'country_code' => 'required|string|max:16',
                'phone' => 'required|string|max:32',
                'password' => 'nullable|string|min:6',
                'customer_group_id' => 'sometimes|nullable|integer|exists:customer_groups,id',
            ]);

            $user->name = $data['name'];
            $user->email = $data['email'];
            $user->country_code = $data['country_code'];
            $user->phone = $data['phone'];
            if (! empty($data['password'])) {
                $user->password = $data['password'];
            }

            if (array_key_exists('customer_group_id', $data)) {
                $user->customer_group_id = $data['customer_group_id'];
            }

            $cc = $user->country_code;
            $ph = $user->phone;
            if ($cc && $ph) {
                $taken = User::where('country_code', $cc)
                    ->where('phone', $ph)
                    ->where('id', '!=', $id)
                    ->exists();
                if ($taken) {
                    return response()->json(['error' => 'Another account uses this phone'], 409);
                }
            }

            $user->save();

            return response()->json(['message' => 'Customer updated', 'customer' => $user->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateCustomer: '.$e->getMessage());

            return response()->json(['error' => 'Error updating customer'], 500);
        }
    }
}
