<?php

namespace App\Service;

/**
 * Service JWT natif (HMAC-SHA256) — RFC 7519
 * Aucune dépendance externe requise.
 */
class JwtService
{
    private string $secret;
    private int $ttl; // durée de vie en secondes

    public function __construct(string $secret, int $ttl = 86400)
    {
        $this->secret = $secret;
        $this->ttl    = $ttl;
    }

    // ── Génération ────────────────────────────────────────────────────────────

    public function generate(array $payload): string
    {
        $now = time();

        $payload = array_merge($payload, [
            'iat' => $now,
            'exp' => $now + $this->ttl,
        ]);

        $header  = $this->base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $body    = $this->base64UrlEncode(json_encode($payload));
        $sig     = $this->sign("{$header}.{$body}");

        return "{$header}.{$body}.{$sig}";
    }

    // ── Validation ────────────────────────────────────────────────────────────

    /**
     * @throws \RuntimeException si le token est invalide ou expiré
     */
    public function validate(string $token): array
    {
        $parts = explode('.', $token);

        if (count($parts) !== 3) {
            throw new \RuntimeException('Token JWT malformé');
        }

        [$header, $body, $signature] = $parts;

        // Vérification de la signature
        $expectedSig = $this->sign("{$header}.{$body}");
        if (!hash_equals($expectedSig, $signature)) {
            throw new \RuntimeException('Signature JWT invalide');
        }

        $payload = json_decode($this->base64UrlDecode($body), true);

        if (!$payload) {
            throw new \RuntimeException('Payload JWT invalide');
        }

        // Vérification de l'expiration
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            throw new \RuntimeException('Token JWT expiré');
        }

        return $payload;
    }

    // ── Utilitaires ───────────────────────────────────────────────────────────

    private function sign(string $data): string
    {
        return $this->base64UrlEncode(
            hash_hmac('sha256', $data, $this->secret, true)
        );
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $data): string
    {
        return base64_decode(strtr($data, '-_', '+/') . str_repeat('=', 3 - (3 + strlen($data)) % 4));
    }
}
