<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Gestion de la configuration de l'envoi automatique de rapports par email.
 * La configuration est persistée dans var/data/email_report_config.json.
 */
#[Route('/api/reports')]
class ReportEmailController extends AbstractController
{
    private string $configPath;

    public function __construct(#[Autowire('%kernel.project_dir%')] string $projectDir)
    {
        $this->configPath = $projectDir . '/var/data/email_report_config.json';
    }

    #[Route('/email-config', name: 'api_reports_email_config_get', methods: ['GET'])]
    public function getConfig(): JsonResponse
    {
        if (!file_exists($this->configPath)) {
            return new JsonResponse($this->defaultConfig());
        }

        $config = json_decode(file_get_contents($this->configPath), true);

        return new JsonResponse($config ?? $this->defaultConfig());
    }

    #[Route('/email-config', name: 'api_reports_email_config_save', methods: ['POST'])]
    public function saveConfig(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Données invalides'], 400);
        }

        // Validation minimale
        $config = [
            'enabled'    => (bool)($data['enabled'] ?? false),
            'recipients' => array_values(array_filter(array_map('trim', $data['recipients'] ?? []))),
            'reportType' => $data['reportType'] ?? 'attendance-rate',
            'format'     => $data['format'] ?? 'pdf',
            'threshold'  => (int)($data['threshold'] ?? 30),
        ];

        $dir = dirname($this->configPath);
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        file_put_contents($this->configPath, json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        return new JsonResponse(['success' => true, 'config' => $config]);
    }

    private function defaultConfig(): array
    {
        return [
            'enabled'    => false,
            'recipients' => [],
            'reportType' => 'attendance-rate',
            'format'     => 'pdf',
            'threshold'  => 30,
        ];
    }
}
