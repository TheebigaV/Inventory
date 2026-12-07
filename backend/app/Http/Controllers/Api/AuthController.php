<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Login user and return token.
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    /**
     * Logout user (revoke token).
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully']);
    }

    /**
     * Get authenticated user.
     */
    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    /**
     * Public user registration.
     */
    public function publicRegister(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'staff',
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    /**
     * Register a new user (Admin only).
     */
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'required|in:admin,staff',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
        ]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'USER_CREATED',
            'model_type' => 'User',
            'model_id' => $user->id,
            'new_value' => ['name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            'description' => "Created user: {$user->name}",
        ]);

        return response()->json($user, 201);
    }


    /**
     * List all users (Admin only).
     */
    public function users(Request $request)
    {
        $users = User::orderBy('created_at', 'desc')->get();
        return response()->json($users);
    }

    /**
     * Update a user (Admin only).
     */
    public function updateUser(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'role' => 'required|in:admin,staff',
            'password' => 'nullable|string|min:8|confirmed',
        ]);

        if ($user->id === $request->user()->id && $request->role !== 'admin') {
            return response()->json(['message' => 'Cannot remove your own admin role'], 403);
        }

        $previous = ['name' => $user->name, 'email' => $user->email, 'role' => $user->role];

        $user->name = $request->name;
        $user->email = $request->email;
        $user->role = $request->role;

        if ($request->filled('password')) {
            $user->password = Hash::make($request->password);
        }

        $user->save();

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'USER_UPDATED',
            'model_type' => 'User',
            'model_id' => $user->id,
            'previous_value' => $previous,
            'new_value' => ['name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            'description' => "Updated user: {$user->name}",
        ]);

        return response()->json($user);
    }

    /**
     * Delete a user (Admin only).
     */
    public function deleteUser(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Cannot delete yourself'], 403);
        }

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'USER_DELETED',
            'model_type' => 'User',
            'model_id' => $user->id,
            'previous_value' => ['name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            'description' => "Deleted user: {$user->name}",
        ]);

        $user->delete();

        return response()->json(['message' => 'User deleted successfully']);
    }
}
