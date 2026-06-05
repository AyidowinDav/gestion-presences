<?php

namespace App\Controller;

use App\Entity\Enseignant;
use App\Entity\Cours;
use App\Entity\Presence;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/enseignants')]
class EnseignantController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/check-unique', name: 'api_enseignants_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        try {
            $nom = $request->query->get('nom', '');
            $prenom = $request->query->get('prenom', '');
            $excludeId = $request->query->get('exclude_id');

            $qb = $this->entityManager->getRepository(Enseignant::class)->createQueryBuilder('e')
                ->select('COUNT(e.id)')
                ->where('e.nom = :nom AND e.prenom = :prenom')
                ->setParameter('nom', $nom)
                ->setParameter('prenom', $prenom);

            if ($excludeId) {
                $qb->andWhere('e.id != :excludeId')->setParameter('excludeId', $excludeId);
            }

            $count = $qb->getQuery()->getSingleScalarResult();

            return new JsonResponse(['isUnique' => (int)$count === 0]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('', name: 'api_enseignants_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        try {
            $search = $request->query->get('search');

            $qb = $this->entityManager->getRepository(Enseignant::class)->createQueryBuilder('e');

            if ($search) {
                $qb->andWhere('e.nom LIKE :search OR e.prenom LIKE :search OR e.grade LIKE :search')
                   ->setParameter('search', '%' . $search . '%');
            }

            $enseignants = $qb->getQuery()->getResult();

            $data = [];
            foreach ($enseignants as $enseignant) {
                $cours = $this->entityManager->getRepository(Cours::class)->findBy(['enseignant' => $enseignant]);
                $coursList = [];
                foreach ($cours as $cour) {
                    $coursList[] = [
                        'id' => $cour->getId(),
                        'code' => $cour->getCode(),
                        'intitule' => $cour->getIntitule()
                    ];
                }

                $data[] = [
                    'id' => $enseignant->getId(),
                    'nom' => $enseignant->getNom(),
                    'prenom' => $enseignant->getPrenom(),
                    'grade' => $enseignant->getGrade(),
                    'uidRfid' => $enseignant->getUidRfid(),
                    'qrCodeData' => $enseignant->getQrCodeData(),
                    'cours' => $coursList
                ];
            }

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des enseignants',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    #[Route('', name: 'api_enseignants_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['nom']) || !isset($data['prenom']) || !isset($data['grade'])) {
            return new JsonResponse(['error' => 'Nom, prénom et grade sont requis'], 400);
        }

        $enseignant = new Enseignant();
        $enseignant->setNom($data['nom']);
        $enseignant->setPrenom($data['prenom']);
        $enseignant->setGrade($data['grade']);

        // Génération automatique de l'UID RFID (8 hex uniques)
        do {
            $uid = strtoupper(bin2hex(random_bytes(4)));
        } while ($this->entityManager->getRepository(Enseignant::class)->findOneBy(['uidRfid' => $uid]));
        $enseignant->setUidRfid($uid);

        // QR code = initiales + grade encodés
        $initiales = strtoupper(substr($data['prenom'], 0, 1) . substr($data['nom'], 0, 1));
        $enseignant->setQrCodeData(base64_encode($initiales . '-' . strtoupper(substr($data['grade'], 0, 3))));

        $this->entityManager->persist($enseignant);
        $this->entityManager->flush();

        return new JsonResponse([
            'id'         => $enseignant->getId(),
            'uidRfid'    => $uid,
            'qrCodeData' => $enseignant->getQrCodeData(),
            'message'    => 'Enseignant créé avec succès',
        ], 201);
    }

    #[Route('/{id}', name: 'api_enseignants_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($id);

        if (!$enseignant) {
            return new JsonResponse(['error' => 'Enseignant non trouvé'], 404);
        }

        $cours = $this->entityManager->getRepository(Cours::class)->findBy(['enseignant' => $enseignant]);
        $coursList = [];
        foreach ($cours as $cour) {
            $coursList[] = [
                'id' => $cour->getId(),
                'code' => $cour->getCode(),
                'intitule' => $cour->getIntitule()
            ];
        }

        return new JsonResponse([
            'id' => $enseignant->getId(),
            'nom' => $enseignant->getNom(),
            'prenom' => $enseignant->getPrenom(),
            'grade' => $enseignant->getGrade(),
            'uidRfid' => $enseignant->getUidRfid(),
            'qrCodeData' => $enseignant->getQrCodeData(),
            'cours' => $coursList
        ]);
    }

    #[Route('/{id}', name: 'api_enseignants_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($id);

        if (!$enseignant) {
            return new JsonResponse(['error' => 'Enseignant non trouvé'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom'])) {
            $enseignant->setNom($data['nom']);
        }
        if (isset($data['prenom'])) {
            $enseignant->setPrenom($data['prenom']);
        }
        if (isset($data['grade'])) {
            $enseignant->setGrade($data['grade']);
        }
        if (array_key_exists('uid_rfid', $data)) {
            $enseignant->setUidRfid($data['uid_rfid'] ?: null);
        }
        if (array_key_exists('qr_code_data', $data)) {
            $enseignant->setQrCodeData($data['qr_code_data'] ?: null);
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Enseignant mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_enseignants_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($id);

        if (!$enseignant) {
            return new JsonResponse(['error' => 'Enseignant non trouvé'], 404);
        }

        // Détacher les présences (enseignant_id nullable → NULL, les records restent)
        $presences = $this->entityManager->getRepository(Presence::class)
            ->findBy(['enseignant' => $enseignant]);
        foreach ($presences as $p) {
            $p->setEnseignant(null);
        }

        // Détacher les cours (enseignant_id nullable sur Cours)
        foreach ($enseignant->getCours() as $cours) {
            $cours->setEnseignant(null);
        }

        $this->entityManager->remove($enseignant);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Enseignant supprimé avec succès']);
    }
}
