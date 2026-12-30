<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class SiteMedia
{
    public static function save(UploadedFile $file, string $directory, int $width, int $height): string
    {
        $info = @getimagesize($file->getRealPath());
        $mime = $file->getMimeType();
        $ext = ['image/png'=>'png','image/jpeg'=>'jpg','image/webp'=>'webp'][$mime] ?? null;
        if (!$info || !$ext || $info[0] !== $width || $info[1] !== $height || ($info['mime']??null) !== $mime) {
            throw ValidationException::withMessages(['image'=>"Upload a valid {$width} × {$height} PNG, JPEG or WebP image."]);
        }
        $path = $file->storeAs($directory, Str::uuid().'.'.$ext, 'local');
        if (!$path) throw ValidationException::withMessages(['image'=>'The image could not be saved.']);
        return $path;
    }

    public static function response(string $path, string $directory)
    {
        abort_unless(preg_match('~^'.preg_quote($directory,'~').'/[0-9a-f-]{36}\.(png|jpg|webp)$~D',$path),404);
        $disk=Storage::disk('local');
        abort_unless($disk->exists($path),404);
        $mime=['png'=>'image/png','jpg'=>'image/jpeg','webp'=>'image/webp'][pathinfo($path,PATHINFO_EXTENSION)];
        return response()->file($disk->path($path),['Content-Type'=>$mime,'X-Content-Type-Options'=>'nosniff','Cache-Control'=>'no-cache']);
    }

    public static function brandUrl(string $asset): string
    {
        $configured = Schema::hasTable('site_integration_settings') && !empty(app(SiteIntegrations::class)->read('brand_'.$asset)['path']);
        return $configured ? route('brand.asset',$asset) : asset($asset.'.svg');
    }
}
