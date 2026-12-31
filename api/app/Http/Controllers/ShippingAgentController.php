<?php

namespace App\Http\Controllers;

use App\Models\ShippingAgent;
use App\Models\User;
use App\Services\ShippingAgents;
use App\Support\PanelRoles;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Admin, Orders, Shipping agents; and the list that customers see. */
class ShippingAgentController extends Controller
{
    /** GET getShippingAgentsPublic: only agents who agreed to be shown, and only what customers need. */
    public function publicList()
    {
        return response()->json(['agents' => ShippingAgent::where('is_active', true)->where('is_public', true)->orderBy('name')->get(['id', 'name', 'city', 'about', 'countries'])]);
    }

    /** GET admin/getShippingAgents */
    public function index()
    {
        $working = DB::table('shipping_agent_jobs as j')->join('orders as o', 'o.id', '=', 'j.order_id')->where('j.status', 'chosen')->whereNull('o.deleted_at')
            ->whereNotIn('o.order_status', ['delivered', 'cancelled', 'refunded'])->groupBy('j.shipping_agent_id')->selectRaw('j.shipping_agent_id, COUNT(*) as n')->pluck('n', 'shipping_agent_id');

        return response()->json(['agents' => ShippingAgent::with('users:id,shipping_agent_id,name,email')->orderBy('name')->get()->map(fn ($agent) => $agent->toArray() + ['working_on' => (int) ($working[$agent->id] ?? 0)])]);
    }

    /** POST admin/saveShippingAgent: a new one, or the one with this id. With an email and a password it also gets a sign-in. */
    public function save(Request $request)
    {
        $data = $request->validate([
            'id' => 'nullable|integer|exists:shipping_agents,id,deleted_at,NULL',
            'name' => 'required|string|max:191', 'contact_name' => 'nullable|string|max:191', 'phone' => 'nullable|string|max:32',
            'city' => 'nullable|string|max:128', 'address' => 'nullable|string|max:500', 'about' => 'nullable|string|max:1000', 'countries' => 'nullable|string|max:500',
            'is_public' => 'required|boolean', 'is_active' => 'required|boolean',
            'login_email' => 'nullable|email|max:191', 'login_password' => 'nullable|string|min:10|max:255',
        ]);
        $agent = DB::transaction(function () use ($data) {
            $agent = ShippingAgent::firstOrNew(['id' => $data['id'] ?? null]);
            $agent->fill($data)->save();
            $this->signIn($agent, strtolower($data['login_email'] ?? ''), $data['login_password'] ?? null);
            if (! $agent->is_active) {
                $this->signOut($agent);
            }

            return $agent;
        });

        return response()->json(['message' => 'Agent saved', 'id' => $agent->id]);
    }

    /** DELETE admin/deleteShippingAgent/{id}: past orders keep the name. */
    public function destroy(int $id)
    {
        $agent = ShippingAgent::findOrFail($id);
        DB::transaction(function () use ($agent) {
            $this->signOut($agent);
            $agent->users()->get()->each->delete();
            $agent->update(['is_active' => false]);
            $agent->delete();
        });

        return response()->json(['message' => 'Agent taken away']);
    }

    /** POST admin/askShippingAgents/{orderId} */
    public function ask(Request $request, int $orderId, ShippingAgents $agents)
    {
        $data = $request->validate([
            'agents' => 'required|array|min:1|max:20', 'agents.*' => 'integer',
            'cartons' => 'required|integer|min:1|max:100000', 'weight_kg' => 'required|numeric|gt:0|max:9999999', 'volume_m3' => 'nullable|numeric|gt:0|max:99999', 'question' => 'nullable|string|max:500',
        ]);
        $agents->ask($orderId, $data['agents'], collect($data)->except('agents')->all() + ['volume_m3' => null, 'question' => null], $request->user()->id);

        return response()->json(['message' => 'The agents get an email', 'agent_jobs' => ShippingAgents::forOrder($orderId)]);
    }

    /** POST admin/chooseShippingAgent/{orderId} */
    public function choose(Request $request, int $orderId, ShippingAgents $agents)
    {
        $agents->choose($orderId, (int) $request->validate(['job_id' => 'required|integer'])['job_id']);

        return response()->json(['message' => 'Agent chosen. Now send the customer your price', 'agent_jobs' => ShippingAgents::forOrder($orderId)]);
    }

    private function signIn(ShippingAgent $agent, string $email, ?string $password): void
    {
        $user = $agent->users()->first();
        if ($email === '' || ($user && $user->email === $email && ! $password)) {
            return;
        }
        if (User::withTrashed()->where('email', $email)->when($user, fn ($q) => $q->where('id', '!=', $user->id))->exists()) {
            throw ValidationException::withMessages(['login_email' => 'This email already has an account. Use another one for the agent.']);
        }
        if (! $user && ! $password) {
            throw ValidationException::withMessages(['login_password' => 'Give the agent a first password.']);
        }
        $user ??= new User;
        $user->fill(['name' => $agent->name, 'email' => $email, 'role_id' => DB::table('roles')->where('name', PanelRoles::AGENT)->value('id')] + ($password ? ['password' => $password] : []));
        $user->shipping_agent_id = $agent->id;
        $user->save();
        $this->signOut($agent);
    }

    private function signOut(ShippingAgent $agent): void
    {
        $agent->users()->get()->each(fn (User $user) => $user->tokens()->delete());
    }
}
