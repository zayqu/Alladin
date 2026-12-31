<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/** A company that ships for Alladin. */
class ShippingAgent extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'contact_name', 'phone', 'city', 'address', 'about', 'countries', 'is_public', 'is_active'];

    protected function casts(): array
    {
        return ['is_public' => 'boolean', 'is_active' => 'boolean'];
    }

    public function users()
    {
        return $this->hasMany(User::class);
    }
}
