<?php

namespace App\Controller;

use App\Entity\Cours;
use App\Entity\Enseignant;
use App\Entity\Filiere;
use App\Entity\Options;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/cours')]
class CoursController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/check-unique', name: 'api_cours_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        $code      = $request->query->get('code', '');
        $filiereId = $request->query->get('filiere_id');
        $optionId  = $request->query->get('option_id');
        $excludeId = $request->query->get('exclude_id');

        // Doublon = même code ET même filière ET même option
        $qb = $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
            ->select('COUNT(c.id)')
            ->where('c.code = :code')
            ->setParameter('code', $code);

        if ($filiereId) {
            $qb->andWhere('c.filiere = :filiereId')->setParameter('filiereId', $filiereId);
        } else {
            $qb->andWhere('c.filiere IS NULL');
        }

        if ($optionId) {
            $qb->andWhere('c.options = :optionId')->setParameter('optionId', $optionId);
        } else {
            $qb->andWhere('c.options IS NULL');
        }

        if ($excludeId) {
            $qb->andWhere('c.id != :excludeId')->setParameter('excludeId', $excludeId);
        }

        $count = $qb->getQuery()->getSingleScalarResult();

        return new JsonResponse(['isUnique' => (int)$count === 0]);
    }

    #[Route('', name: 'api_cours_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        try {
            $filiereId = $request->query->get('filiere_id');
            $optionId = $request->query->get('option_id');
            $niveau = $request->query->get('niveau');
            $semestre = $request->query->get('semestre');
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

            if ($semestre) {
                $qb->andWhere('c.semestre = :semestre')
                   ->setParameter('semestre', $semestre);
            }

            if ($search) {
                $qb->andWhere('c.code LIKE :search OR c.intitule LIKE :search')
                   ->setParameter('search', '%' . $search . '%');
            }

            $cours = $qb->getQuery()->getResult();

            $data = [];
            foreach ($cours as $cour) {
                $data[] = $this->formatCours($cour);
            }

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des cours',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    #[Route('', name: 'api_cours_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['code']) || !isset($data['intitule']) || !isset($data['niveau']) || !isset($data['semestre'])) {
            return new JsonResponse(['error' => 'Code, intitulé, niveau et semestre sont requis'], 400);
        }

        // Résolution filière / option
        $filiere = !empty($data['filiere_id'])
            ? $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id'])
            : null;
        $option = !empty($data['option_id'])
            ? $this->entityManager->getRepository(Options::class)->find($data['option_id'])
            : null;

        // Doublon = même code ET même filière ET même option
        $dupQb = $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
            ->select('COUNT(c.id)')
            ->where('c.code = :code')->setParameter('code', $data['code']);
        if ($filiere) {
            $dupQb->andWhere('c.filiere = :fil')->setParameter('fil', $filiere);
        } else {
            $dupQb->andWhere('c.filiere IS NULL');
        }
        if ($option) {
            $dupQb->andWhere('c.options = :opt')->setParameter('opt', $option);
        } else {
            $dupQb->andWhere('c.options IS NULL');
        }
        if ((int)$dupQb->getQuery()->getSingleScalarResult() > 0) {
            return new JsonResponse([
                'error'   => 'Ce code de cours existe déjà pour cette filière/option',
                'message' => 'Un cours avec ce code existe déjà pour la même filière et la même option. Changez la filière ou l\'option pour réutiliser ce code.',
            ], 409);
        }

        $cours = new Cours();
        $cours->setCode($data['code']);
        $cours->setIntitule($data['intitule']);
        $cours->setNiveau($data['niveau']);
        $cours->setSemestre((int)$data['semestre']);
        $cours->setCredits((int)($data['credits'] ?? 3));
        $cours->setNbHeures((int)($data['nbHeures'] ?? $data['nb_heures'] ?? $data['heures'] ?? 24));

        if (!empty($data['enseignant_id'])) {
            $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id']);
            if ($enseignant) {
                $cours->setEnseignant($enseignant);
            }
        }

        if ($filiere) {
            $cours->setFiliere($filiere);
        }
        if ($option) {
            $cours->setOptions($option);
        }

        $this->entityManager->persist($cours);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $cours->getId(),
            'message' => 'Cours créé avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_cours_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        try {
            $cours = $this->entityManager->getRepository(Cours::class)->find($id);

            if (!$cours) {
                return new JsonResponse(['error' => 'Cours non trouvé'], 404);
            }

            return new JsonResponse($this->formatCours($cours));
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la récupération du cours', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_cours_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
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
            $cours->setSemestre((int)$data['semestre']);
        }
        if (isset($data['credits'])) {
            $cours->setCredits((int)$data['credits']);
        }
        if (isset($data['nbHeures'])) {
            $cours->setNbHeures((int)$data['nbHeures']);
        }

        if (!empty($data['enseignant_id'])) {
            $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id']);
            if ($enseignant) {
                $cours->setEnseignant($enseignant);
            }
        }

        if (!empty($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $cours->setFiliere($filiere);
            }
        }

        if (!empty($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $cours->setOptions($option);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Cours mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_cours_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $cours = $this->entityManager->getRepository(Cours::class)->find($id);

        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }

        $seancesCount = (int) $this->entityManager->getRepository(Seance::class)
            ->createQueryBuilder('s')->select('COUNT(s.id)')
            ->where('s.cours = :cours')->setParameter('cours', $cours)
            ->getQuery()->getSingleScalarResult();

        if ($seancesCount > 0) {
            return new JsonResponse([
                'error'   => 'Suppression impossible',
                'message' => "Ce cours possède $seancesCount séance(s). Supprimez-les d'abord.",
            ], 400);
        }

        $this->entityManager->remove($cours);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Cours supprimé avec succès']);
    }

    private function formatCours(Cours $cours): array
    {
        return [
            'id' => $cours->getId(),
            'code' => $cours->getCode(),
            'intitule' => $cours->getIntitule(),
            'niveau' => $cours->getNiveau(),
            'semestre' => $cours->getSemestre(),
            'credits' => $cours->getCredits(),
            'nbHeures' => $cours->getNbHeures(),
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
                'id'  => $cours->getOptions()->getId(),
                'nom' => $cours->getOptions()->getNom(),
                'code'=> $cours->getOptions()->getCode(),
            ] : null
        ];
    }
}
