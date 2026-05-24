<?php

namespace App\Tests;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\Response;

class ApiTest extends WebTestCase
{
    private $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->client = static::createClient();
    }

    public function testDashboardApi(): void
    {
        $this->client->request('GET', '/api/dashboard');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertArrayHasKey('stats', $data);
        $this->assertArrayHasKey('totalEtudiants', $data['stats']);
        $this->assertArrayHasKey('totalEnseignants', $data['stats']);
        $this->assertArrayHasKey('totalCours', $data['stats']);
    }

    public function testEtudiantsListApi(): void
    {
        $this->client->request('GET', '/api/etudiants');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testEnseignantsListApi(): void
    {
        $this->client->request('GET', '/api/enseignants');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testCoursListApi(): void
    {
        $this->client->request('GET', '/api/cours');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testSeancesListApi(): void
    {
        $this->client->request('GET', '/api/seances');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testSallesListApi(): void
    {
        $this->client->request('GET', '/api/salles');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testFilieresListApi(): void
    {
        $this->client->request('GET', '/api/filieres');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testOptionsListApi(): void
    {
        $this->client->request('GET', '/api/options');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testPresencesListApi(): void
    {
        $this->client->request('GET', '/api/presences');

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertIsArray($data);
    }

    public function testAuthApiLogin(): void
    {
        $this->client->request('POST', '/api/auth/login', [], [], [], json_encode([
            'email' => 'admin@universite.com',
            'password' => 'password'
        ]));

        $this->assertEquals(Response::HTTP_OK, $this->client->getResponse()->getStatusCode());

        $response = $this->client->getResponse()->getContent();
        $data = json_decode($response, true);

        $this->assertArrayHasKey('token', $data);
    }

    public function testRfidScanApi(): void
    {
        // Test d'un scan RFID pour un étudiant et une salle donnés
        $this->client->request('POST', '/api/presences/scan', [], [], [], json_encode([
            'uidRfid' => 'A1B2C3D4',
            'salleId' => 1
        ]));

        // Le serveur devrait répondre 200 si un cours est en cours, ou 404 si aucun cours n'est trouvé
        $status = $this->client->getResponse()->getStatusCode();
        $this->assertContains($status, [Response::HTTP_OK, Response::HTTP_NOT_FOUND, Response::HTTP_CREATED]);
    }

    public function testRfidScanEnseignantApi(): void
    {
        // Test d'un scan RFID pour un enseignant (UID de test défini dans les fixtures)
        $this->client->request('POST', '/api/presences/scan', [], [], [], json_encode([
            'uidRfid' => 'T1A2B3C4',
            'salleId' => 1
        ]));

        $response = $this->client->getResponse();
        $this->assertContains($response->getStatusCode(), [Response::HTTP_OK, Response::HTTP_CREATED]);

        $data = json_decode($response->getContent(), true);
        $this->assertEquals('Enseignant', $data['user']['type'] ?? 'Enseignant');
    }
}
