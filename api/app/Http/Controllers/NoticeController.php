<?php

namespace App\Http\Controllers;

use App\Models\CustomerNotice;
use App\Models\PushDevice;
use App\Models\User;
use App\Services\CustomerNotices;
use Illuminate\Http\Request;

/** The customer's notifications, which emails they want, and their phones. */
class NoticeController extends Controller
{
    private const DEVICES = 10;

    public function index(Request $request)
    {
        $before = $request->validate(['before' => 'nullable|integer|min:1'])['before'] ?? null;

        return response()->json(CustomerNotices::list($request->user(), $before ? (int) $before : null));
    }

    /** Everything up to this one was on the screen. */
    public function read(Request $request)
    {
        $id = (int) $request->validate(['id' => 'required|integer|min:1'])['id'];
        $user = $request->user();
        $newest = (int) CustomerNotice::where('user_id', $user->id)->where('id', '<=', $id)->max('id');
        // Never back: another device may have read further.
        User::whereKey($user->id)->where('notices_read_id', '<', $newest)->update(['notices_read_id' => $newest]);

        return response()->json(['unread' => CustomerNotices::unread($user->refresh())]);
    }

    public function settings(Request $request)
    {
        return response()->json(['settings' => $request->user()->only(['email', 'email_order_news', 'email_messages'])]);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate(['email_order_news' => 'required|boolean', 'email_messages' => 'required|boolean']);
        $request->user()->forceFill($data)->save();

        return $this->settings($request);
    }

    public function addDevice(Request $request)
    {
        $data = $request->validate(['token' => ['required', 'string', 'max:191', 'regex:/^Expo(nent)?PushToken\[[^\]\s]+\]$/'], 'platform' => 'required|in:android,ios']);
        // A phone belongs to whoever is signed in on it now.
        PushDevice::updateOrCreate(['token' => $data['token']], ['user_id' => $request->user()->id, 'platform' => $data['platform']])->touch();
        $keep = PushDevice::where('user_id', $request->user()->id)->latest('updated_at')->latest('id')->limit(self::DEVICES)->pluck('id');
        PushDevice::where('user_id', $request->user()->id)->whereNotIn('id', $keep)->delete();

        return response()->json(['message' => 'Saved']);
    }

    public function removeDevice(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|max:191']);
        PushDevice::where('user_id', $request->user()->id)->where('token', $data['token'])->delete();

        return response()->json(['message' => 'Removed']);
    }
}
