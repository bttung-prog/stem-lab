<?php

namespace App\Modules\Auth;

use App\Modules\User\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'email', 'otp', 'expires_at', 'attempts', 'verified_at'])]
class ForgotPasswordOtp extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
