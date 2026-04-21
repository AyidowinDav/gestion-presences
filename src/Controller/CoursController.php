<?php

namespace App\Controller;

use App\Entity\Cours;
use App\Entity\Enseignant;
use App\Entity\Filiere;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/cours')]
class CoursController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_cours_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');
        $optionId = $request->query->get('option_id');
        $niveau = $request->query->get('niveau');
        $search = $request->query->get('search');

        $qb = $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
            ->leftJoin('c.enseignant', 'e')
            ->leftJoin('c.filiere', 'f')
            ->leftJoin('c.options', 'o')
            ->select('c', 'e', 'f', 'o');

        if ($filiereId) {
            $qb->andWhere('c.filiere = :filiereId')
               ->setParameter('filiereId', $filiereId);
        }

        if ($optionId) {
            $qb->andWhere('c.options = :optionId')
               ->setParameter('optionId', $optionId);
        }

        if ($niveau) {
            $qb->andWhere('c.niveau = :niveau')
               ->setParameter('niveau', $niveau);
        }

        if ($search) {
            $qb->andWhere('c.code LIKE :search OR c.intitule LIKE :search')
               ->setParameter('search', '%' . $search . '%');
        }

        $cours = $qb->getQuery()->getResult();

        $data = [];
        foreach ($cours as $cour) {
            $data[] = [
                'id' => $cour->getId(),
                'code' => $cour->getCode(),
                'intitule' => $cour->getIntitule(),
                'niveau' => $cour->getNiveau(),
                'semestre' => $cour->getSemestre(),
                'enseignant' => $cour->getEnseignant() ? [
                    'id' => $cour->getEnseignant()->getId(),
                    'nom' => $cour->getEnseignant()->getNom(),
                    'prenom' => $cour->getEnseignant()->getPrenom(),
                    'grade' => $cour->getEnseignant()->getGrade()
                ] : null,
                'filiere' => $cour->getFiliere() ? [
                    'id' => $cour->getFiliere()->getId(),
                    'nom' => $cour->getFiliere()->getNom(),
                    'code' => $cour->getFiliere()->getCode()
                ] : null,
                'options' => $cour->getOptions() ? [
                    'id' => $cour->getOptions()->getId(),
                    'nom' => $cour->getOptions()->getNom(),
                    'code' => $cour->getOptions()->getCode()
                ] : null
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_cours_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $cours = new Cours();
        $cours->setCode($data['code']);
        $cours->setIntitule($data['intitule']);
        $cours->setNiveau($data['niveau']);
        $cours->setSemestre($data['semestre']);

        if (isset($data['enseignant_id'])) {
            $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id']);
            if ($enseignant) {
                $cours->setEnseignant($enseignant);
            }
        }

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $cours->setFiliere($filiere);
            }
        }

        if (isset($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $cours->setOptions($option);
            }
        }

        $this->entityManager->persist($cours);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $cours->getId(),
            'message' => 'Cours créé avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_cours_update', methods: ['PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $cours = $this->entityManager->getRepository(Cours::class)->find($id);

        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['code'])) {
            $cours->setCode($data['code']);
        }
        if (isset($data['intitule'])) {
            $cours->setIntitule($data['intitule']);
        }
        if (isset($data['niveau'])) {
            $cours->setNiveau($data['niveau']);
        }
        if (isset($data['semestre'])) {
            $cours->setSemestre($data['semestre']);
        }

        if (isset($data['enseignant_id'])) {
            $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id']);
            if ($enseignant) {
                $cours->setEnseignant($enseignant);
            }
        }

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $cours->setFiliere($filiere);
            }
        }

        if (isset($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $cours->setOptions($option);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Cours mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_cours_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $cours = $this->entityManager->getRepository(Cours::class)->find($id);

        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }

        $this->entityManager->remove($cours);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Cours supprimé avec succès']);
    }

    #[Route('/{id}', name: 'api_cours_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $cours = $this->entityManager->getRepository(Cours::class)->find($id);

        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }

        return new JsonResponse([
            'id' => $cours->getId(),
            'code' => $cours->getCode(),
            'intitule' => $cours->getIntitule(),
            'niveau' => $cours->getNiveau(),
            'semestre' => $cours->getSemestre(),
            'enseignant' => $cours->getEnseignant() ? [
                'id' => $cours->getEnseignant()->getId(),
                'nom' => $cours->getEnseignant()->getNom(),
                'prenom' => $cours->getEnseignant()->getPrenom(),
                'grade' => $cours->getEnseignant()->getGrade()
            ] : null,
            'filiere' => $cours->getFiliere() ? [
                'id' => $cours->getFiliere()->getId(),
                'nom' => $cours->getFiliere()->getNom(),
                'code' => $cours->getFiliere()->getCode()
            ] : null,
            'options' => $cours->getOptions() ? [
                'id' => $cours->getOptions()->getId(),
                'nom' => $cours->getOptions()->getNom(),
                'code' => $cours->getOptions()->getCode()
            ] : null
        ]);
    }
}
