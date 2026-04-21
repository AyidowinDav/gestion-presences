<?php

namespace App\Controller;

use App\Entity\Enseignant;
use App\Entity\Cours;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/enseignants')]
class EnseignantController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_enseignants_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $search = $request->query->get('search');

        $qb = $this->entityManager->getRepository(Enseignant::class)->createQueryBuilder('e');

        if ($search) {
            $qb->andWhere('e.nom LIKE :search OR e.prenom LIKE :search OR e.grade LIKE :search')
               ->setParameter('search', '%' . $search . '%');
        }

        $enseignants = $qb->getQuery()->getResult();

        $data = [];
        foreach ($enseignants as $enseignant) {
            // Récupérer les cours associés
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
    }

    #[Route('', name: 'api_enseignants_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $enseignant = new Enseignant();
        $enseignant->setNom($data['nom']);
        $enseignant->setPrenom($data['prenom']);
        $enseignant->setGrade($data['grade']);

        if (isset($data['uid_rfid'])) {
            $enseignant->setUidRfid($data['uid_rfid']);
        }

        if (isset($data['qr_code_data'])) {
            $enseignant->setQrCodeData($data['qr_code_data']);
        }

        $this->entityManager->persist($enseignant);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $enseignant->getId(),
            'message' => 'Enseignant créé avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_enseignants_update', methods: ['PUT'])]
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
        if (isset($data['uid_rfid'])) {
            $enseignant->setUidRfid($data['uid_rfid']);
        }
        if (isset($data['qr_code_data'])) {
            $enseignant->setQrCodeData($data['qr_code_data']);
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Enseignant mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_enseignants_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($id);

        if (!$enseignant) {
            return new JsonResponse(['error' => 'Enseignant non trouvé'], 404);
        }

        $this->entityManager->remove($enseignant);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Enseignant supprimé avec succès']);
    }

    #[Route('/{id}', name: 'api_enseignants_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($id);

        if (!$enseignant) {
            return new JsonResponse(['error' => 'Enseignant non trouvé'], 404);
        }

        // Récupérer les cours associés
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
}
