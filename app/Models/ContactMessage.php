<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class ContactMessage extends Model
{
    protected $fillable = ['name','email','subject','body','status'];
    protected $hidden = ['name','email','subject','body'];

    protected function casts(): array
    {
        return [
            'name'=>'encrypted', 'email'=>'encrypted',
            'subject'=>'encrypted', 'body'=>'encrypted',
        ];
    }
}
