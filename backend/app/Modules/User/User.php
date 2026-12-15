<?php

namespace App\Modules\User;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Foundation\Auth\User as Authenticatable;

#[Fillable(['username', 'email', 'google_id', 'password', 'fullname', 'role', 'status', 'lastlogin'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable {}
