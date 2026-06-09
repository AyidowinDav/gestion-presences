-- =====================================================================
--  GESTION DES PRÉSENCES — Script d'implémentation de la base de données
--  SGBD cible : MySQL 8.x / 9.x (moteur InnoDB, encodage utf8mb4)
--  Auteur : (projet gestion-presences)
--  Conforme au nouveau diagramme de classes.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Création / sélection de la base
-- ---------------------------------------------------------------------
DROP DATABASE IF EXISTS gestion_presences;
CREATE DATABASE gestion_presences
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE gestion_presences;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. UTILISATEUR (authentification — administrateur)
-- ---------------------------------------------------------------------
CREATE TABLE `user` (
    id_user   INT          NOT NULL AUTO_INCREMENT,
    nom       VARCHAR(255) NOT NULL,
    prenom    VARCHAR(255) NOT NULL,
    email     VARCHAR(180) NOT NULL,
    password  VARCHAR(255) NOT NULL,
    role      VARCHAR(50)  NOT NULL DEFAULT 'ROLE_ADMIN',
    CONSTRAINT pk_user PRIMARY KEY (id_user),
    CONSTRAINT uq_user_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. CENTRE (site / campus de l'école)
-- ---------------------------------------------------------------------
CREATE TABLE centre (
    id_centre INT          NOT NULL AUTO_INCREMENT,
    nom       VARCHAR(150) NOT NULL,
    CONSTRAINT pk_centre PRIMARY KEY (id_centre),
    CONSTRAINT uq_centre_nom UNIQUE (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. ANNÉE ACADÉMIQUE
-- ---------------------------------------------------------------------
CREATE TABLE annee_academique (
    id_annee          INT        NOT NULL AUTO_INCREMENT,
    annee_academique  VARCHAR(9) NOT NULL,   -- ex : 2025-2026
    CONSTRAINT pk_annee PRIMARY KEY (id_annee),
    CONSTRAINT uq_annee UNIQUE (annee_academique)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. FILIÈRE
-- ---------------------------------------------------------------------
CREATE TABLE filiere (
    id_filiere INT          NOT NULL AUTO_INCREMENT,
    nom        VARCHAR(150) NOT NULL,
    code       VARCHAR(15)  NOT NULL,
    CONSTRAINT pk_filiere PRIMARY KEY (id_filiere),
    CONSTRAINT uq_filiere_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. OPTIONS  (une option appartient à une filière)
-- ---------------------------------------------------------------------
CREATE TABLE options (
    id_option  INT          NOT NULL AUTO_INCREMENT,
    nom        VARCHAR(150) NOT NULL,
    code       VARCHAR(15)  NOT NULL,
    id_filiere INT          NOT NULL,
    CONSTRAINT pk_options PRIMARY KEY (id_option),
    CONSTRAINT uq_options_code UNIQUE (code),
    CONSTRAINT fk_options_filiere FOREIGN KEY (id_filiere)
        REFERENCES filiere (id_filiere) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. SALLE  (une salle est contenue dans un centre)
-- ---------------------------------------------------------------------
CREATE TABLE salle (
    id_salle  INT         NOT NULL AUTO_INCREMENT,
    nom       VARCHAR(10) NOT NULL,
    capacite  INT         NOT NULL,
    id_centre INT         NOT NULL,
    CONSTRAINT pk_salle PRIMARY KEY (id_salle),
    CONSTRAINT uq_salle_nom UNIQUE (nom),
    CONSTRAINT fk_salle_centre FOREIGN KEY (id_centre)
        REFERENCES centre (id_centre) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. ENSEIGNANT
-- ---------------------------------------------------------------------
CREATE TABLE enseignant (
    id_enseignant INT          NOT NULL AUTO_INCREMENT,
    nom           VARCHAR(255) NOT NULL,
    prenom        VARCHAR(255) NOT NULL,
    grade         VARCHAR(50)  NOT NULL,
    uid_rfid      VARCHAR(255) NULL,
    qr_code_data  VARCHAR(255) NULL,
    CONSTRAINT pk_enseignant PRIMARY KEY (id_enseignant),
    CONSTRAINT uq_enseignant_rfid UNIQUE (uid_rfid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. ÉTUDIANT
-- ---------------------------------------------------------------------
CREATE TABLE etudiant (
    id_etudiant  INT          NOT NULL AUTO_INCREMENT,
    matricule    VARCHAR(50)  NOT NULL,
    nom          VARCHAR(255) NOT NULL,
    prenom       VARCHAR(255) NOT NULL,
    niveau       VARCHAR(10)  NOT NULL,
    uid_rfid     VARCHAR(255) NULL,
    qr_code_data VARCHAR(255) NULL,
    statut       VARCHAR(25)  NOT NULL DEFAULT 'actif',
    CONSTRAINT pk_etudiant PRIMARY KEY (id_etudiant),
    CONSTRAINT uq_etudiant_matricule UNIQUE (matricule),
    CONSTRAINT uq_etudiant_rfid UNIQUE (uid_rfid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. COURS
-- ---------------------------------------------------------------------
CREATE TABLE cours (
    id_cours  INT          NOT NULL AUTO_INCREMENT,
    code      VARCHAR(15)  NOT NULL,
    intitule  VARCHAR(100) NOT NULL,
    niveau    VARCHAR(10)  NOT NULL,
    semestre  INT          NOT NULL,
    credits   INT          NOT NULL,
    nb_heures INT          NOT NULL,
    CONSTRAINT pk_cours PRIMARY KEY (id_cours),
    CONSTRAINT uq_cours_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. INSCRIPTION  (entité associative : un étudiant est inscrit dans
--     une option, pour une année académique, dans un centre.
--     La filière n'est PAS stockée ici : elle se déduit de l'option
--     via options.id_filiere — pas de redondance.)
-- ---------------------------------------------------------------------
CREATE TABLE inscription (
    id_inscription INT NOT NULL AUTO_INCREMENT,
    id_etudiant    INT NOT NULL,
    id_annee       INT NOT NULL,
    id_centre      INT NOT NULL,
    id_option      INT NOT NULL,
    CONSTRAINT pk_inscription PRIMARY KEY (id_inscription),
    CONSTRAINT uq_inscription UNIQUE (id_etudiant, id_annee),
    CONSTRAINT fk_inscription_etudiant FOREIGN KEY (id_etudiant)
        REFERENCES etudiant (id_etudiant) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_annee FOREIGN KEY (id_annee)
        REFERENCES annee_academique (id_annee) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_centre FOREIGN KEY (id_centre)
        REFERENCES centre (id_centre) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_option FOREIGN KEY (id_option)
        REFERENCES options (id_option) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. SÉANCE  (un cours, dans une salle, effectué par un enseignant)
--     heure_entree_ens / heure_sortie_ens = émargement de l'enseignant
-- ---------------------------------------------------------------------
CREATE TABLE seance (
    id_seance        INT         NOT NULL AUTO_INCREMENT,
    `date`           DATE        NOT NULL,
    heure_debut      TIME        NOT NULL,
    heure_fin        TIME        NOT NULL,
    heure_entree_ens TIME        NULL,
    heure_sortie_ens TIME        NULL,
    `type`           VARCHAR(15) NOT NULL,
    statut           VARCHAR(15) NOT NULL,
    id_cours         INT         NOT NULL,
    id_salle         INT         NOT NULL,
    id_enseignant    INT         NOT NULL,
    CONSTRAINT pk_seance PRIMARY KEY (id_seance),
    CONSTRAINT fk_seance_cours FOREIGN KEY (id_cours)
        REFERENCES cours (id_cours) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_seance_salle FOREIGN KEY (id_salle)
        REFERENCES salle (id_salle) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_seance_enseignant FOREIGN KEY (id_enseignant)
        REFERENCES enseignant (id_enseignant) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. PRÉSENCE  (présence d'un étudiant à une séance)
-- ---------------------------------------------------------------------
CREATE TABLE presence (
    id_presence      INT         NOT NULL AUTO_INCREMENT,
    heure_entree     DATETIME    NOT NULL,
    heure_sortie     DATETIME    NULL,
    mode_entree      VARCHAR(20) NOT NULL,
    mode_sortie      VARCHAR(20) NULL,
    statut           VARCHAR(20) NOT NULL,
    sortie_anticipee TINYINT(1)  NOT NULL DEFAULT 0,
    id_seance        INT         NOT NULL,
    id_etudiant      INT         NOT NULL,
    CONSTRAINT pk_presence PRIMARY KEY (id_presence),
    CONSTRAINT uq_presence UNIQUE (id_seance, id_etudiant),
    CONSTRAINT fk_presence_seance FOREIGN KEY (id_seance)
        REFERENCES seance (id_seance) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_presence_etudiant FOREIGN KEY (id_etudiant)
        REFERENCES etudiant (id_etudiant) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 13. COURS_OPTION  (N:N — un cours est ciblé par plusieurs options)
-- ---------------------------------------------------------------------
CREATE TABLE cours_option (
    id_cours  INT NOT NULL,
    id_option INT NOT NULL,
    CONSTRAINT pk_cours_option PRIMARY KEY (id_cours, id_option),
    CONSTRAINT fk_co_cours FOREIGN KEY (id_cours)
        REFERENCES cours (id_cours) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_co_option FOREIGN KEY (id_option)
        REFERENCES options (id_option) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 14. COURS_ENSEIGNANT  (N:N — un cours est dispensé par des enseignants)
-- ---------------------------------------------------------------------
CREATE TABLE cours_enseignant (
    id_cours      INT NOT NULL,
    id_enseignant INT NOT NULL,
    CONSTRAINT pk_cours_enseignant PRIMARY KEY (id_cours, id_enseignant),
    CONSTRAINT fk_ce_cours FOREIGN KEY (id_cours)
        REFERENCES cours (id_cours) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ce_enseignant FOREIGN KEY (id_enseignant)
        REFERENCES enseignant (id_enseignant) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
--  JEU DE DONNÉES MINIMAL (vérification de la cohérence des clés)
-- =====================================================================
INSERT INTO `user` (nom, prenom, email, password, role) VALUES
    ('Admin', 'Systeme', 'admin@universite.com', '$2y$13$exempleHashBcryptADefinir1234567890abcdef', 'ROLE_ADMIN');

INSERT INTO centre (nom) VALUES
    ('Centre de Cotonou'),
    ('Centre de Porto-Novo');

INSERT INTO annee_academique (annee_academique) VALUES
    ('2025-2026');

INSERT INTO filiere (nom, code) VALUES
    ('Genie Logiciel', 'GL'),
    ('Reseaux et Telecoms', 'RT');

INSERT INTO options (nom, code, id_filiere) VALUES
    ('Developpement Web', 'GL-DEV', 1),
    ('Securite Reseaux', 'RT-SEC', 2);

INSERT INTO salle (nom, capacite, id_centre) VALUES
    ('A1', 40, 1),
    ('B2', 30, 1),
    ('C1', 25, 2);

INSERT INTO enseignant (nom, prenom, grade, uid_rfid, qr_code_data) VALUES
    ('Dossou', 'Marc', 'Maitre-Assistant', 'RFID-ENS-001', 'QR-ENS-001');

INSERT INTO etudiant (matricule, nom, prenom, niveau, uid_rfid, qr_code_data, statut) VALUES
    ('MAT-0001', 'Agbessi', 'Awa', 'L1', 'RFID-ETU-001', 'QR-ETU-001', 'actif'),
    ('MAT-0002', 'Koffi',   'Jean','L1', 'RFID-ETU-002', 'QR-ETU-002', 'actif');

INSERT INTO cours (code, intitule, niveau, semestre, credits, nb_heures) VALUES
    ('INF101', 'Algorithmique', 'L1', 1, 4, 30),
    ('INF102', 'Bases de donnees', 'L1', 1, 3, 25);

INSERT INTO inscription (id_etudiant, id_annee, id_centre, id_option) VALUES
    (1, 1, 1, 1),
    (2, 1, 1, 1);

INSERT INTO cours_option (id_cours, id_option) VALUES
    (1, 1), (2, 1);

INSERT INTO cours_enseignant (id_cours, id_enseignant) VALUES
    (1, 1), (2, 1);

INSERT INTO seance (`date`, heure_debut, heure_fin, heure_entree_ens, heure_sortie_ens, `type`, statut, id_cours, id_salle, id_enseignant) VALUES
    ('2026-01-12', '08:00:00', '10:00:00', '08:03:00', '10:01:00', 'CM', 'termine', 1, 1, 1);

INSERT INTO presence (heure_entree, heure_sortie, mode_entree, mode_sortie, statut, sortie_anticipee, id_seance, id_etudiant) VALUES
    ('2026-01-12 08:05:00', '2026-01-12 10:00:00', 'rfid', 'rfid', 'present', 0, 1, 1),
    ('2026-01-12 08:20:00', '2026-01-12 09:30:00', 'rfid', 'rfid', 'retard',  1, 1, 2);

-- =====================================================================
--  CONTRÔLE : présences par centre (objectif fonctionnel demandé)
--  Presence -> Seance -> Salle -> Centre
-- =====================================================================
-- SELECT c.nom AS centre, COUNT(*) AS nb_presences
-- FROM presence p
--   JOIN seance s ON s.id_seance = p.id_seance
--   JOIN salle  sa ON sa.id_salle = s.id_salle
--   JOIN centre c  ON c.id_centre = sa.id_centre
-- GROUP BY c.id_centre, c.nom;
