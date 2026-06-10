import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Filter, Eye, AlertCircle, Users, Upload } from 'lucide-react';
import apiService, { Etudiant, Filiere, Option, Centre, AnneeAcademique } from '../services/api';
import Modal from '../components/Modal';
import AddStudentForm from '../components/forms/AddStudentForm';
import ImportStudentsForm from '../components/forms/ImportStudentsForm';
import StudentDetailView from '../components/StudentDetailView';
import EditStudentForm from '../components/forms/EditStudentForm';
import { useAppData } from '../context/AppDataContext';

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function StudentsPage() {
  const { data, loading, error: contextError, refreshStudents, refreshFilieres } = useAppData();
  const students = data.students;
  const filieres = data.filieres;
  const options = data.options;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedCentre, setSelectedCentre] = useState('');
  const [selectedAnnee, setSelectedAnnee] = useState('');
  const [centres, setCentres] = useState<Centre[]>([]);
  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    apiService.getCentres().then(setCentres).catch(() => setCentres([]));
    apiService.getAnneesAcademiques().then(setAnnees).catch(() => setAnnees([]));
  }, []);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);

  const loadData = async () => {
    setLocalError('');
    await refreshStudents();
    await refreshFilieres();
  };

  const filteredStudents = (students as any[]).filter((student: any) => {
    const matchesSearch = (student.nom || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.prenom || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.matricule || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFiliere = !selectedFiliere || (student as any).filiere?.nom === selectedFiliere;
    const matchesOption = !selectedOption || student.options?.nom === selectedOption;
    const matchesNiveau = !selectedNiveau || student.niveau === selectedNiveau;
    const matchesCentre = !selectedCentre || (student as any).centre?.nom === selectedCentre;
    const matchesAnnee = !selectedAnnee || (student as any).anneeAcademique?.anneeAcademique === selectedAnnee;

    return matchesSearch && matchesFiliere && matchesOption && matchesNiveau && matchesCentre && matchesAnnee;
  });

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet étudiant ?')) {
      try {
        await apiService.deleteEtudiant(id);
        await refreshStudents();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddStudent = () => {
    setShowAddModal(true);
  };

  const handleAddStudentSubmit = async (formData: any) => {
    try {
      await apiService.createEtudiant(formData);
      setShowAddModal(false);
      await refreshStudents();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout de l\'étudiant');
    }
  };

  const handleEditStudent = (id: number) => {
    setEditingStudentId(id);
  };

  const handleViewStudent = (id: number) => {
    setSelectedStudentId(id);
  };

  const handleEditStudentSubmit = async (formData: any) => {
    try {
      await apiService.updateEtudiant(editingStudentId!, formData);
      setEditingStudentId(null);
      setLocalError('');
      await refreshStudents();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la mise à jour de l\'étudiant');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2 flex-shrink-0" />
            <p className="text-slate-700 text-sm">{error}</p>
          </div>
          <button onClick={loadData} className="ml-4 px-3 py-1 bg-slate-900 text-white text-sm rounded hover:bg-slate-800">
            Réessayer
          </button>
        </div>
      )}
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inscriptions</h1>
          <p className="text-gray-600 mt-1">Inscrivez et gérez les étudiants (filière, option, centre, année académique)</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50">
            <Upload className="w-5 h-5 mr-2" />
            Importer (CSV)
          </button>
          <button
            onClick={handleAddStudent}
            className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
            <Plus className="w-5 h-5 mr-2" />
            Nouvelle inscription
          </button>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-gray-50 rounded-lg">
              <Users className="w-6 h-6 text-slate-700" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Étudiants</p>
              <p className="text-2xl font-bold text-gray-900">{students.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-gray-50 rounded-lg">
              <Users className="w-6 h-6 text-slate-700" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Étudiants Actifs</p>
              <p className="text-2xl font-bold text-gray-900">
                {(students as any[]).filter((s) => s.statut === 'actif').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Filtres</h2>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <Filter className="w-4 h-4 mr-2" />
            {showFilters ? 'Masquer' : 'Afficher'}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filière
              </label>
              <select
                value={selectedFiliere}
                onChange={(e) => setSelectedFiliere(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Toutes les filières</option>
                {filieres.map((filiere: Filiere) => (
                  <option key={filiere.id} value={filiere.nom}>
                    {filiere.nom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Option
              </label>
              <select
                value={selectedOption}
                onChange={(e) => setSelectedOption(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
                disabled={!selectedFiliere}
              >
                <option value="">Toutes les options</option>
                {options
                  .filter((option: any) => !selectedFiliere || (option as any).filiere?.nom === selectedFiliere || (option as any).filieres?.some((f: any) => f.nom === selectedFiliere))
                  .map((option: any) => (
                    <option key={option.id} value={(option as any).nom}>
                      {(option as any).nom}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Centre
              </label>
              <select
                value={selectedCentre}
                onChange={(e) => setSelectedCentre(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Tous les centres</option>
                {centres.map((c: Centre) => (
                  <option key={c.id} value={c.nom}>{c.nom}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Année académique
              </label>
              <select
                value={selectedAnnee}
                onChange={(e) => setSelectedAnnee(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Toutes les années</option>
                {annees.map((a: AnneeAcademique) => (
                  <option key={a.id} value={a.anneeAcademique}>{a.anneeAcademique}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Niveau
              </label>
              <select
                value={selectedNiveau}
                onChange={(e) => setSelectedNiveau(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Tous les niveaux</option>
                {niveaux.map((niveau: string) => (
                  <option key={niveau} value={niveau}>
                    {niveau}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recherche
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher par nom, prénom ou matricule..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tableau des étudiants */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Matricule
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nom & Prénom
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Niveau
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Filière
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Option
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Centre
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Année
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(filteredStudents as any[]).map((student: Etudiant) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {student.matricule}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.nom} {student.prenom}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.niveau}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.filiere?.nom || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.options?.nom || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(student as any).centre?.nom || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(student as any).anneeAcademique?.anneeAcademique || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${student.statut === 'actif'
                      ? 'bg-gray-100 text-slate-800'
                      : 'bg-gray-100 text-slate-800'
                      }`}>
                      {student.statut}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleViewStudent(student.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditStudent(student.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun étudiant trouvé</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedFiliere || selectedNiveau
                ? 'Essayez de modifier vos filtres'
                : 'Commencez par ajouter des étudiants'}
            </p>
          </div>
        )}
      </div>

      {/* Add Student Modal - moved inside space-y-6 container */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter un étudiant"
      >
        <AddStudentForm
          onSubmit={handleAddStudentSubmit}
          onCancel={() => setShowAddModal(false)}
          filieres={filieres}
          options={options}
        />
      </Modal>

      {/* Import CSV étudiants par filière */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Importer des étudiants (CSV)"
      >
        <ImportStudentsForm
          filieres={filieres}
          onClose={() => setShowImportModal(false)}
          onDone={refreshStudents}
        />
      </Modal>

      {/* Student Detail View */}
      {selectedStudentId && (
        <StudentDetailView
          studentId={selectedStudentId}
          onClose={() => setSelectedStudentId(null)}
        />
      )}

      {/* Edit Student Modal */}
      {editingStudentId && (
        <Modal
          isOpen={true}
          onClose={() => setEditingStudentId(null)}
          title="Modifier un étudiant"
        >
          <EditStudentForm
            studentId={editingStudentId}
            initialStudent={students.find(s => s.id === editingStudentId)}
            filieres={filieres}
            options={options}
            onSubmit={handleEditStudentSubmit}
            onCancel={() => setEditingStudentId(null)}
          />
        </Modal>
      )}
    </div>
  );
}





