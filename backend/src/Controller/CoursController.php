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
        $excludeId = $request->query->get('exclude_id');

        // Un cours = une matière unique : doublon = même code.
        $qb = $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
            ->select('COUNT(c.id)')
            ->where('c.code = :code')
            ->setParameter('code', $code);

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
            $optionId  = $request->query->get('option_id');
            $niveau    = $request->query->get('niveau');
            $semestre  = $request->query->get('semestre');
            $search    = $request->query->get('search');

            $qb = $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
                ->leftJoin('c.enseignant', 'e')->addSelect('e');

            if ($filiereId) {
                $qb->innerJoin('c.filieres', 'f')
                   ->andWhere('f.id = :filiereId')->setParameter('filiereId', $filiereId);
            }
            if ($optionId) {
                $qb->innerJoin('c.optionsList', 'o')
                   ->andWhere('o.id = :optionId')->setParameter('optionId', $optionId);
            }
            if ($niveau) {
                $qb->andWhere('c.niveau = :niveau')->setParameter('niveau', $niveau);
            }
            if ($semestre) {
                $qb->andWhere('c.semestre = :semestre')->setParameter('semestre', $semestre);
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

        // Doublon = même code (matière unique)
        $dup = (int) $this->entityManager->getRepository(Cours::class)->createQueryBuilder('c')
            ->select('COUNT(c.id)')
            ->where('c.code = :code')->setParameter('code', $data['code'])
            ->getQuery()->getSingleScalarResult();
        if ($dup > 0) {
            return new JsonResponse([
                'error'   => 'Ce code de cours existe déjà',
                'message' => 'Un cours avec ce code existe déjà. Choisissez un autre code.',
            ], 409);
        }

        $cours = new Cours();
        $cours->setCode($data['code']);
        $cours->setIntitule($data['intitule']);
        $cours->setNiveau($data['niveau']);
        $cours->setSemestre((int)$data['semestre']);
        $cours->setCredits((int)($data['credits'] ?? 0));
        $cours->setNbHeures((int)($data['nbHeures'] ?? $data['nb_heures'] ?? $data['heures'] ?? 0));

        if (!empty($data['enseignant_id'])) {
            $enseignant = $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id']);
            if ($enseignant) {
                $cours->setEnseignant($enseignant);
            }
        }

        $this->applyFilieres($cours, $data);
        $this->applyOptions($cours, $data);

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

        if (isset($data['code']))     { $cours->setCode($data['code']); }
        if (isset($data['intitule'])) { $cours->setIntitule($data['intitule']); }
        if (isset($data['niveau']))   { $cours->setNiveau($data['niveau']); }
        if (isset($data['semestre'])) { $cours->setSemestre((int)$data['semestre']); }
        if (isset($data['credits']))  { $cours->setCredits((int)$data['credits']); }
        if (isset($data['nbHeures'])) { $cours->setNbHeures((int)$data['nbHeures']); }

        if (array_key_exists('enseignant_id', $data)) {
            $enseignant = !empty($data['enseignant_id'])
                ? $this->entityManager->getRepository(Enseignant::class)->find($data['enseignant_id'])
                : null;
            $cours->setEnseignant($enseignant);
        }

        // Filières / options : remplacées seulement si la clé est fournie
        if (array_key_exists('filiere_ids', $data) || array_key_exists('filiere_id', $data)) {
            $cours->clearFilieres();
            $this->applyFilieres($cours, $data);
        }
        if (array_key_exists('option_ids', $data) || array_key_exists('option_id', $data)) {
            $cours->clearOptions();
            $this->applyOptions($cours, $data);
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

    /** Accepte filiere_ids (tableau) ou filiere_id (unique, rétro-compat). */
    private function applyFilieres(Cours $cours, array $data): void
    {
        $ids = $data['filiere_ids'] ?? (!empty($data['filiere_id']) ? [$data['filiere_id']] : []);
        foreach ((array) $ids as $fid) {
            if (!$fid) { continue; }
            $f = $this->entityManager->getRepository(Filiere::class)->find($fid);
            if ($f) { $cours->addFiliere($f); }
        }
    }

    /** Accepte option_ids (tableau) ou option_id (unique, rétro-compat). */
    private function applyOptions(Cours $cours, array $data): void
    {
        $ids = $data['option_ids'] ?? (!empty($data['option_id']) ? [$data['option_id']] : []);
        foreach ((array) $ids as $oid) {
            if (!$oid) { continue; }
            $o = $this->entityManager->getRepository(Options::class)->find($oid);
            if ($o) { $cours->addOption($o); }
        }
    }

    private function formatCours(Cours $cours): array
    {
        $filieres = [];
        foreach ($cours->getFilieres() as $f) {
            $filieres[] = ['id' => $f->getId(), 'nom' => $f->getNom(), 'code' => $f->getCode()];
        }
        $options = [];
        foreach ($cours->getOptionsList() as $o) {
            $options[] = ['id' => $o->getId(), 'nom' => $o->getNom(), 'code' => $o->getCode()];
        }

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
            // Nouveau modèle : tableaux
            'filieres' => $filieres,
            'options'  => $options,
            // Rétro-compatibilité : premier élément (ancien format)
            'filiere' => $filieres[0] ?? null,
            'option'  => $options[0] ?? null,
        ];
    }
}
