<?php

namespace App\Controller;

use App\Entity\AnneeAcademique;
use App\Entity\Centre;
use App\Entity\Etudiant;
use App\Entity\Inscription;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/inscriptions')]
class InscriptionController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    private function format(Inscription $i): array
    {
        $etu     = $i->getEtudiant();
        $option  = $i->getOption();
        $filiere = $i->getFiliere(); // déduite de l'option
        $centre  = $i->getCentre();
        $annee   = $i->getAnneeAcademique();

        return [
            'id'       => $i->getId(),
            'etudiant' => $etu ? [
                'id'        => $etu->getId(),
                'matricule' => $etu->getMatricule(),
                'nom'       => $etu->getNom(),
                'prenom'    => $etu->getPrenom(),
            ] : null,
            'option'  => $option ? ['id' => $option->getId(), 'nom' => $option->getNom(), 'code' => $option->getCode()] : null,
            'filiere' => $filiere ? ['id' => $filiere->getId(), 'nom' => $filiere->getNom(), 'code' => $filiere->getCode()] : null,
            'centre'  => $centre ? ['id' => $centre->getId(), 'nom' => $centre->getNom()] : null,
            'annee'   => $annee ? ['id' => $annee->getId(), 'anneeAcademique' => $annee->getAnneeAcademique()] : null,
        ];
    }

    #[Route('', name: 'api_inscriptions_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $inscriptions = $this->entityManager->getRepository(Inscription::class)->findAll();

        return new JsonResponse(array_map(fn(Inscription $i) => $this->format($i), $inscriptions));
    }

    #[Route('', name: 'api_inscriptions_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        foreach (['etudiantId', 'anneeId', 'centreId', 'optionId'] as $champ) {
            if (empty($data[$champ])) {
                return new JsonResponse(['error' => "Le champ '$champ' est requis"], 400);
            }
        }

        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($data['etudiantId']);
        $annee    = $this->entityManager->getRepository(AnneeAcademique::class)->find($data['anneeId']);
        $centre   = $this->entityManager->getRepository(Centre::class)->find($data['centreId']);
        $option   = $this->entityManager->getRepository(Options::class)->find($data['optionId']);

        if (!$etudiant || !$annee || !$centre || !$option) {
            return new JsonResponse(['error' => 'Étudiant, année, centre ou option introuvable'], 404);
        }

        // Unicité : un étudiant ne peut être inscrit qu'une fois par année
        $deja = $this->entityManager->getRepository(Inscription::class)
            ->findOneBy(['etudiant' => $etudiant, 'anneeAcademique' => $annee]);
        if ($deja) {
            return new JsonResponse(['error' => 'Cet étudiant est déjà inscrit pour cette année académique'], 400);
        }

        $inscription = new Inscription();
        $inscription->setEtudiant($etudiant);
        $inscription->setAnneeAcademique($annee);
        $inscription->setCentre($centre);
        $inscription->setOption($option);

        $this->entityManager->persist($inscription);
        $this->entityManager->flush();

        return new JsonResponse($this->format($inscription), 201);
    }

    #[Route('/{id}', name: 'api_inscriptions_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $inscription = $this->entityManager->getRepository(Inscription::class)->find($id);
        if (!$inscription) {
            return new JsonResponse(['error' => 'Inscription non trouvée'], 404);
        }

        return new JsonResponse($this->format($inscription));
    }

    #[Route('/{id}', name: 'api_inscriptions_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $inscription = $this->entityManager->getRepository(Inscription::class)->find($id);
        if (!$inscription) {
            return new JsonResponse(['error' => 'Inscription non trouvée'], 404);
        }

        $this->entityManager->remove($inscription);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Inscription supprimée avec succès']);
    }
}
