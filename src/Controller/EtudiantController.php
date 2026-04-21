<?php

namespace App\Controller;

use App\Entity\Etudiant;
use App\Entity\Filiere;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/etudiants')]
class EtudiantController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_etudiants_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');
        $optionId = $request->query->get('option_id');
        $niveau = $request->query->get('niveau');
        $search = $request->query->get('search');

        $qb = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
            ->leftJoin('e.filiere', 'f')
            ->leftJoin('e.options', 'o')
            ->select('e', 'f', 'o');

        if ($filiereId) {
            $qb->andWhere('e.filiere = :filiereId')
               ->setParameter('filiereId', $filiereId);
        }

        if ($optionId) {
            $qb->andWhere('e.options = :optionId')
               ->setParameter('optionId', $optionId);
        }

        if ($niveau) {
            $qb->andWhere('e.niveau = :niveau')
               ->setParameter('niveau', $niveau);
        }

        if ($search) {
            $qb->andWhere('e.nom LIKE :search OR e.prenom LIKE :search OR e.matricule LIKE :search')
               ->setParameter('search', '%' . $search . '%');
        }

        $etudiants = $qb->getQuery()->getResult();

        $data = [];
        foreach ($etudiants as $etudiant) {
            $data[] = [
                'id' => $etudiant->getId(),
                'matricule' => $etudiant->getMatricule(),
                'nom' => $etudiant->getNom(),
                'prenom' => $etudiant->getPrenom(),
                'niveau' => $etudiant->getNiveau(),
                'statut' => $etudiant->getStatut(),
                'uidRfid' => $etudiant->getUidRfid(),
                'qrCodeData' => $etudiant->getQrCodeData(),
                'filiere' => $etudiant->getFiliere() ? [
                    'id' => $etudiant->getFiliere()->getId(),
                    'nom' => $etudiant->getFiliere()->getNom(),
                    'code' => $etudiant->getFiliere()->getCode()
                ] : null,
                'options' => $etudiant->getOptions() ? [
                    'id' => $etudiant->getOptions()->getId(),
                    'nom' => $etudiant->getOptions()->getNom(),
                    'code' => $etudiant->getOptions()->getCode()
                ] : null
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_etudiants_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $etudiant = new Etudiant();
        $etudiant->setMatricule($data['matricule']);
        $etudiant->setNom($data['nom']);
        $etudiant->setPrenom($data['prenom']);
        $etudiant->setNiveau($data['niveau']);
        $etudiant->setStatut($data['statut'] ?? 'actif');

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $etudiant->setFiliere($filiere);
            }
        }

        if (isset($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $etudiant->setOptions($option);
            }
        }

        if (isset($data['uid_rfid'])) {
            $etudiant->setUidRfid($data['uid_rfid']);
        }

        if (isset($data['qr_code_data'])) {
            $etudiant->setQrCodeData($data['qr_code_data']);
        }

        $this->entityManager->persist($etudiant);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $etudiant->getId(),
            'message' => 'Étudiant créé avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_etudiants_update', methods: ['PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['matricule'])) {
            $etudiant->setMatricule($data['matricule']);
        }
        if (isset($data['nom'])) {
            $etudiant->setNom($data['nom']);
        }
        if (isset($data['prenom'])) {
            $etudiant->setPrenom($data['prenom']);
        }
        if (isset($data['niveau'])) {
            $etudiant->setNiveau($data['niveau']);
        }
        if (isset($data['statut'])) {
            $etudiant->setStatut($data['statut']);
        }
        if (isset($data['uid_rfid'])) {
            $etudiant->setUidRfid($data['uid_rfid']);
        }
        if (isset($data['qr_code_data'])) {
            $etudiant->setQrCodeData($data['qr_code_data']);
        }

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $etudiant->setFiliere($filiere);
            }
        }

        if (isset($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $etudiant->setOptions($option);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Étudiant mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_etudiants_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        $this->entityManager->remove($etudiant);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Étudiant supprimé avec succès']);
    }

    #[Route('/{id}', name: 'api_etudiants_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        return new JsonResponse([
            'id' => $etudiant->getId(),
            'matricule' => $etudiant->getMatricule(),
            'nom' => $etudiant->getNom(),
            'prenom' => $etudiant->getPrenom(),
            'niveau' => $etudiant->getNiveau(),
            'statut' => $etudiant->getStatut(),
            'uidRfid' => $etudiant->getUidRfid(),
            'qrCodeData' => $etudiant->getQrCodeData(),
            'filiere' => $etudiant->getFiliere() ? [
                'id' => $etudiant->getFiliere()->getId(),
                'nom' => $etudiant->getFiliere()->getNom(),
                'code' => $etudiant->getFiliere()->getCode()
            ] : null,
            'options' => $etudiant->getOptions() ? [
                'id' => $etudiant->getOptions()->getId(),
                'nom' => $etudiant->getOptions()->getNom(),
                'code' => $etudiant->getOptions()->getCode()
            ] : null
        ]);
    }
}
