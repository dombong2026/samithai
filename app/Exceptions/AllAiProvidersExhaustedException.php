<?php

namespace App\Exceptions;

use RuntimeException;

final class AllAiProvidersExhaustedException extends RuntimeException
{
    public function __construct()
    {
        parent::__construct('All free AI engines are currently unavailable. Please try again later.');
    }
}
