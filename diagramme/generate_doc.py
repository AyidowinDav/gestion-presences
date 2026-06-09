# -*- coding: utf-8 -*-
"""Génère le document Word : dictionnaire des données, MLD, SLR, script SQL."""
import os
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BASE = os.path.dirname(os.path.abspath(__file__))
SQL_PATH = os.path.join(BASE, "gestion_presences.sql")
OUT = os.path.join(BASE, "Documentation_base_de_donnees_v2.docx")

NAVY = RGBColor(0x1E, 0x40, 0xAF)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

doc = Document()
# Police par défaut
normal = doc.styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(11)


def shade_cell(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hexcolor)
    tcPr.append(shd)


def set_repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    th = OxmlElement("w:tblHeader")
    th.set(qn("w:val"), "true")
    trPr.append(th)


def h1(text):
    p = doc.add_heading(text, level=1)
    for r in p.runs:
        r.font.color.rgb = NAVY
    return p


def h2(text):
    p = doc.add_heading(text, level=2)
    for r in p.runs:
        r.font.color.rgb = NAVY
    return p


def header_row(table, labels):
    cells = table.rows[0].cells
    for i, lab in enumerate(labels):
        cells[i].text = ""
        run = cells[i].paragraphs[0].add_run(lab)
        run.bold = True
        run.font.color.rgb = WHITE
        shade_cell(cells[i], "1E40AF")
    set_repeat_header(table.rows[0])


# =====================================================================
#  PAGE DE TITRE
# =====================================================================
title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = title.add_run("Application de Gestion des Présences")
run.bold = True
run.font.size = Pt(22)
run.font.color.rgb = NAVY

sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = sub.add_run("Dictionnaire des données · MLD · SLR · Script d'implémentation")
r.font.size = Pt(13)
r.italic = True

intro = doc.add_paragraph()
intro.alignment = WD_ALIGN_PARAGRAPH.CENTER
intro.add_run("Conforme au diagramme de classes — Base de données : gestion_presences (MySQL / InnoDB / utf8mb4)")

doc.add_paragraph()

# =====================================================================
#  1. DICTIONNAIRE DES DONNÉES
# =====================================================================
h1("1. Dictionnaire des données")

leg = doc.add_paragraph()
leg.add_run("Légende des types : ").bold = True
leg.add_run("A = Alphabétique · AN = Alphanumérique · N = Numérique · "
            "D = Date · T = Heure (Time) · DT = Date-heure (DateTime) · B = Booléen.")

nb = doc.add_paragraph()
nb.add_run("Remarque : ").bold = True
nb.add_run("conformément au diagramme, les classes Étudiant et Enseignant héritent de "
           "User (généralisation) ; elles sont matérialisées en tables distinctes portant "
           "leurs propres attributs. Les attributs d'identifiant (id) et les clés étrangères "
           "ne figurent pas dans le dictionnaire (ils apparaissent dans le MLD et le SLR).")

dico = [
    ("User", [
        ("nom", "Nom de l'administrateur", "A", "255"),
        ("prenom", "Prénom de l'administrateur", "A", "255"),
        ("password", "Mot de passe de l'administrateur", "AN", "255"),
        ("email", "Adresse mail de l'administrateur", "AN", "180"),
        ("role", "Rôle de l'administrateur", "A", "50"),
    ]),
    ("Etudiant", [
        ("matricule", "Matricule de l'étudiant", "AN", "50"),
        ("nom", "Nom de l'étudiant", "A", "255"),
        ("prenom", "Prénom de l'étudiant", "A", "255"),
        ("niveau", "Niveau de l'étudiant", "AN", "10"),
        ("uidRfid", "Identifiant RFID", "AN", "255"),
        ("qrCodeData", "Code QR", "AN", "255"),
        ("statut", "Statut de l'étudiant", "A", "25"),
    ]),
    ("Enseignant", [
        ("nom", "Nom de l'enseignant", "A", "255"),
        ("prenom", "Prénom de l'enseignant", "A", "255"),
        ("grade", "Grade", "A", "50"),
        ("uidRfid", "Identifiant RFID", "AN", "255"),
        ("qrCodeData", "Code QR", "AN", "255"),
    ]),
    ("Filière", [
        ("nom", "Nom de la filière", "A", "150"),
        ("code", "Code filière", "A", "15"),
    ]),
    ("Options", [
        ("nom", "Nom de l'option", "A", "150"),
        ("code", "Code option", "A", "15"),
    ]),
    ("Centre", [
        ("nom", "Nom du centre", "A", "150"),
    ]),
    ("Année académique", [
        ("anneeAcademique", "Année académique (ex : 2025-2026)", "AN", "9"),
    ]),
    ("Inscription", [
        ("—", "Entité associative : aucun attribut propre (clés étrangères vers Étudiant, "
              "Année académique, Centre et Option ; la filière se déduit de l'option)", "—", "—"),
    ]),
    ("Salle", [
        ("nom", "Nom de la salle", "A", "10"),
        ("capacite", "Capacité d'accueil", "N", "—"),
    ]),
    ("Cours", [
        ("code", "Code du cours", "AN", "15"),
        ("intitule", "Nom du cours", "A", "100"),
        ("niveau", "Niveau", "A", "10"),
        ("semestre", "Semestre", "N", "—"),
        ("credits", "Crédit", "N", "—"),
        ("nbHeures", "Volume horaire", "N", "—"),
    ]),
    ("Seance", [
        ("date", "Date de la séance", "D", "—"),
        ("heureDebut", "Heure de début", "T", "—"),
        ("heureFin", "Heure de fin", "T", "—"),
        ("heureEntreeEns", "Heure d'entrée de l'enseignant (émargement)", "T", "—"),
        ("heureSortieEns", "Heure de sortie de l'enseignant (émargement)", "T", "—"),
        ("type", "Type de séance (CM, TD, TP…)", "A", "15"),
        ("statut", "Statut de la séance", "A", "15"),
    ]),
    ("Presence", [
        ("heureEntree", "Heure d'entrée", "DT", "—"),
        ("heureSortie", "Heure de sortie", "DT", "—"),
        ("modeEntree", "Mode d'entrée (RFID, QR, manuel)", "A", "20"),
        ("modeSortie", "Mode de sortie", "A", "20"),
        ("statut", "Statut de présence", "A", "20"),
        ("sortieAnticipee", "Sortie anticipée", "B", "—"),
    ]),
]

total_rows = 1 + sum(len(attrs) for _, attrs in dico)
table = doc.add_table(rows=total_rows, cols=5)
table.style = "Table Grid"
table.alignment = WD_TABLE_ALIGNMENT.CENTER
header_row(table, ["Classe", "Attributs", "Description", "Type", "Taille"])

r = 1
for classe, attrs in dico:
    start = r
    for (att, desc, typ, taille) in attrs:
        cells = table.rows[r].cells
        cells[0].text = classe if r == start else ""
        cells[1].text = att
        cells[2].text = desc
        cells[3].text = typ
        cells[4].text = taille
        r += 1
    # fusion verticale de la colonne Classe
    if r - start > 1:
        merged = table.cell(start, 0)
        for k in range(start + 1, r):
            merged = merged.merge(table.cell(k, 0))
        merged.text = classe
    # gras sur le nom de la classe
    for p in table.cell(start, 0).paragraphs:
        for run in p.runs:
            run.bold = True

doc.add_paragraph()

# =====================================================================
#  2. RÈGLES DE GESTION & CARDINALITÉS
# =====================================================================
doc.add_page_break()
h1("2. Règles de gestion et cardinalités")
doc.add_paragraph("Associations issues du diagramme de classes (le verbe est celui porté "
                  "par l'association).")

cards = [
    ("Filière – Option", "Appartenir", "1 : 1..*",
     "Une filière regroupe au moins une option ; une option appartient à une seule filière."),
    ("Option – Cours", "spécialise (N:M via Cours-Option)", "1..* : 0..*",
     "Une option cible plusieurs cours ; un cours peut être partagé par plusieurs options."),
    ("Enseignant – Cours", "Dispenser (N:M via Cours-Enseignant)", "1..* : 0..*",
     "Un enseignant dispense plusieurs cours ; un cours est dispensé par au moins un enseignant."),
    ("Enseignant – Séance", "Effectuer", "1 : 1..*",
     "Un enseignant effectue plusieurs séances ; une séance est assurée par un seul enseignant."),
    ("Cours – Séance", "Composer", "1 : 0..*",
     "Un cours compose plusieurs séances ; une séance porte sur un seul cours."),
    ("Salle – Séance", "Accueillir", "1 : 0..*",
     "Une salle accueille plusieurs séances ; une séance se déroule dans une seule salle."),
    ("Centre – Salle", "Contenir", "1 : 1..*",
     "Un centre contient au moins une salle ; une salle appartient à un seul centre."),
    ("Séance – Présence", "enregistre / Participer", "1 : 0..*",
     "Une séance enregistre plusieurs présences ; une présence concerne une seule séance."),
    ("Étudiant – Présence", "Participer", "1 : 0..*",
     "Un étudiant cumule plusieurs présences ; une présence concerne un seul étudiant."),
    ("Étudiant – Inscription", "Faire", "1 : 0..*",
     "Un étudiant réalise une ou plusieurs inscriptions ; une inscription concerne un étudiant."),
    ("Année académique – Inscription", "Concerner", "1 : 0..*",
     "Une année académique concerne plusieurs inscriptions ; une inscription porte sur une année."),
    ("Centre – Inscription", "être", "1 : 0..*",
     "Une inscription est rattachée à un seul centre."),
    ("Option – Inscription", "Affecter", "1 : 0..*",
     "Une inscription affecte l'étudiant à une option ; la filière en découle "
     "(Option appartient à Filière), donc elle n'est pas stockée à nouveau."),
    ("User – Étudiant / Enseignant", "Généralisation (héritage)", "—",
     "Étudiant et Enseignant spécialisent User (matérialisés en tables séparées)."),
]

ctab = doc.add_table(rows=1 + len(cards), cols=4)
ctab.style = "Table Grid"
ctab.alignment = WD_TABLE_ALIGNMENT.CENTER
header_row(ctab, ["Association", "Verbe", "Cardinalité", "Règle de gestion"])
for i, (assoc, verbe, card, regle) in enumerate(cards, start=1):
    cells = ctab.rows[i].cells
    cells[0].text = assoc
    cells[1].text = verbe
    cells[2].text = card
    cells[3].text = regle
    for p in cells[0].paragraphs:
        for run in p.runs:
            run.bold = True

# =====================================================================
#  3. MLD
# =====================================================================
doc.add_page_break()
h1("3. Modèle Logique des Données (MLD)")
note = doc.add_paragraph()
note.add_run("Convention : ").bold = True
note.add_run("la clé primaire est ")
run = note.add_run("soulignée")
run.underline = True
note.add_run(" ; une clé étrangère est précédée du symbole # (et notée en ")
note.add_run("italique").italic = True
note.add_run(").")

# (relation, [(nom, role)]) role: 'pk','fk','normal'
mld = [
    ("user", [("id_user", "pk"), ("nom", "n"), ("prenom", "n"), ("email", "n"),
              ("password", "n"), ("role", "n")]),
    ("centre", [("id_centre", "pk"), ("nom", "n")]),
    ("annee_academique", [("id_annee", "pk"), ("annee_academique", "n")]),
    ("filiere", [("id_filiere", "pk"), ("nom", "n"), ("code", "n")]),
    ("options", [("id_option", "pk"), ("nom", "n"), ("code", "n"), ("id_filiere", "fk")]),
    ("salle", [("id_salle", "pk"), ("nom", "n"), ("capacite", "n"), ("id_centre", "fk")]),
    ("enseignant", [("id_enseignant", "pk"), ("nom", "n"), ("prenom", "n"), ("grade", "n"),
                    ("uid_rfid", "n"), ("qr_code_data", "n")]),
    ("etudiant", [("id_etudiant", "pk"), ("matricule", "n"), ("nom", "n"), ("prenom", "n"),
                  ("niveau", "n"), ("uid_rfid", "n"), ("qr_code_data", "n"), ("statut", "n")]),
    ("cours", [("id_cours", "pk"), ("code", "n"), ("intitule", "n"), ("niveau", "n"),
               ("semestre", "n"), ("credits", "n"), ("nb_heures", "n")]),
    ("inscription", [("id_inscription", "pk"), ("id_etudiant", "fk"), ("id_annee", "fk"),
                     ("id_centre", "fk"), ("id_option", "fk")]),
    ("seance", [("id_seance", "pk"), ("date", "n"), ("heure_debut", "n"), ("heure_fin", "n"),
                ("heure_entree_ens", "n"), ("heure_sortie_ens", "n"), ("type", "n"),
                ("statut", "n"), ("id_cours", "fk"), ("id_salle", "fk"), ("id_enseignant", "fk")]),
    ("presence", [("id_presence", "pk"), ("heure_entree", "n"), ("heure_sortie", "n"),
                  ("mode_entree", "n"), ("mode_sortie", "n"), ("statut", "n"),
                  ("sortie_anticipee", "n"), ("id_seance", "fk"), ("id_etudiant", "fk")]),
    ("cours_option", [("id_cours", "pk-fk"), ("id_option", "pk-fk")]),
    ("cours_enseignant", [("id_cours", "pk-fk"), ("id_enseignant", "pk-fk")]),
]

for rel, attrs in mld:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)
    rn = p.add_run(rel + " (")
    rn.bold = True
    for i, (name, role) in enumerate(attrs):
        if i:
            p.add_run(", ")
        if role == "fk":
            run = p.add_run("#" + name)
            run.italic = True
        elif role == "pk":
            run = p.add_run(name)
            run.bold = True
            run.underline = True
        elif role == "pk-fk":
            run = p.add_run("#" + name)
            run.bold = True
            run.underline = True
            run.italic = True
        else:
            p.add_run(name)
    p.add_run(")").bold = True

# =====================================================================
#  3. SLR
# =====================================================================
doc.add_page_break()
h1("4. Schéma Logique des Relations (SLR)")
doc.add_paragraph("Pour chaque relation : clé primaire et contraintes d'intégrité référentielle "
                  "(clés étrangères et leur table de référence).")

slr = [
    ("user", "id_user", []),
    ("centre", "id_centre", []),
    ("annee_academique", "id_annee", []),
    ("filiere", "id_filiere", []),
    ("options", "id_option", [("id_filiere", "filiere(id_filiere)")]),
    ("salle", "id_salle", [("id_centre", "centre(id_centre)")]),
    ("enseignant", "id_enseignant", []),
    ("etudiant", "id_etudiant", []),
    ("cours", "id_cours", []),
    ("inscription", "id_inscription", [
        ("id_etudiant", "etudiant(id_etudiant)"),
        ("id_annee", "annee_academique(id_annee)"),
        ("id_centre", "centre(id_centre)"),
        ("id_option", "options(id_option)"),
    ]),
    ("seance", "id_seance", [
        ("id_cours", "cours(id_cours)"),
        ("id_salle", "salle(id_salle)"),
        ("id_enseignant", "enseignant(id_enseignant)"),
    ]),
    ("presence", "id_presence", [
        ("id_seance", "seance(id_seance)"),
        ("id_etudiant", "etudiant(id_etudiant)"),
    ]),
    ("cours_option", "id_cours, id_option", [
        ("id_cours", "cours(id_cours)"),
        ("id_option", "options(id_option)"),
    ]),
    ("cours_enseignant", "id_cours, id_enseignant", [
        ("id_cours", "cours(id_cours)"),
        ("id_enseignant", "enseignant(id_enseignant)"),
    ]),
]

for rel, pk, fks in slr:
    p = doc.add_paragraph()
    p.add_run(rel.upper()).bold = True
    p2 = doc.add_paragraph(style="List Bullet")
    p2.add_run("Clé primaire : ").bold = True
    p2.add_run(pk)
    if fks:
        for col, ref in fks:
            pf = doc.add_paragraph(style="List Bullet")
            pf.add_run("Clé étrangère : ").bold = True
            pf.add_run(f"{col} en référence à {ref}")
    else:
        pn = doc.add_paragraph(style="List Bullet")
        pn.add_run("Aucune clé étrangère.")

# =====================================================================
#  4. SCRIPT D'IMPLÉMENTATION
# =====================================================================
doc.add_page_break()
h1("5. Script d'implémentation (MySQL)")
doc.add_paragraph("Script testé avec succès sur MySQL 9.x (WAMP). Il crée la base "
                  "gestion_presences, ses 14 tables, 16 clés étrangères et un jeu de "
                  "données minimal de vérification.")

with open(SQL_PATH, "r", encoding="utf-8") as f:
    sql_text = f.read()

for line in sql_text.splitlines():
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.space_before = Pt(0)
    run = p.add_run(line if line else " ")
    run.font.name = "Consolas"
    run.font.size = Pt(8)

doc.save(OUT)
print("Document genere :", OUT)
