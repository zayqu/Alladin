<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Services\DatabaseBackup;
use App\Support\LockedFile;
use App\Support\PanelRoles;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

/** Backups hold every customer: administrators only, whatever rights somebody else was given. */
class AdminBackupController extends Controller
{
    private function administrator(Request $request): void
    {
        abort_unless(PanelRoles::isAdministrator($request->user()?->id), response()->json(['error' => 'Only an administrator can do this.'], 403));
    }

    public function getBackups(Request $request)
    {
        $this->administrator($request);

        return response()->json(['set_up' => DatabaseBackup::isSetUp(), 'attention' => DatabaseBackup::needsAttention(), 'backups' => DatabaseBackup::all()]);
    }

    /** The password stays with the owner. Older files still open only with the password they were made with. */
    public function setBackupPassword(Request $request, DatabaseBackup $backup)
    {
        $this->administrator($request);
        $data = $request->validate(['password' => 'required|string|min:12|max:200|confirmed', 'my_password' => 'required|string'], ['password.min' => 'Use at least 12 characters.', 'password.confirmed' => 'The two backup passwords are not the same.']);
        if (! Hash::check($data['my_password'], $request->user()->password)) {
            throw ValidationException::withMessages(['my_password' => 'That is not your sign-in password.']);
        }
        ['lock' => $lock, 'salt' => $salt] = LockedFile::lockFor($data['password']);
        StoreSetting::current()->forceFill(['backup_lock' => $lock, 'backup_salt' => $salt])->save();

        return $this->makeBackup($request, $backup);
    }

    public function makeBackup(Request $request, DatabaseBackup $backup)
    {
        $this->administrator($request);
        try {
            $backup->make();
        } catch (\Throwable $e) {
            Log::error('Backup failed: '.$e->getMessage());

            return response()->json(['error' => 'The backup could not be made. '.$e->getMessage()], 422);
        }

        return $this->getBackups($request);
    }

    public function downloadBackup(Request $request, string $name)
    {
        $this->administrator($request);
        $path = DatabaseBackup::path($name);

        return $path ? response()->download($path, $name, ['Content-Type' => 'application/octet-stream', 'Cache-Control' => 'private, no-store']) : response()->json(['error' => 'This backup is no longer there.'], 404);
    }
}
