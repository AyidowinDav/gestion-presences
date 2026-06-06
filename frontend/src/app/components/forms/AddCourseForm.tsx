import { useState } from 'react';
import { AlertCircle, BookOpen, User, Award } from 'lucide-react';

interface AddCourseFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  filieres?: any[];
  options?: any[];
  teachers?: any[];
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const semestres = [1, 2, 3, 4, 5, 6];

export default function AddCourseForm({
  onSubmit,
  onCancel,
  filieres = [],
  options = [],
  teachers = []
}: AddCourseFormProps) {
  const [formData, setFormData] = useState({
    code: '',
    intitule: '',
    niveau: '',
    semestre: 1,
    credits: 3,
    nbHeures: 24,
    filieres: [] as any[],
    options: [] as any[],
    enseignant: null as any,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const toggleFiliere = (f: any) => {
    setFormData(prev => {
      const has = prev.filieres.some((x: any) => x.id === f.id);
      const filieres = has ? prev.filieres.filter((x: any) => x.id !== f.id) : [...prev.filieres, f];
      const filIds = filieres.map((x: any) => x.id);
      // retire les options dont la filière n'est plus cochée
      const opts = prev.options.filter((o: any) => filIds.includes(o.filiere_id));
      return { ...prev, filieres, options: opts };
    });
  };

  const toggleOption = (o: any) => {
    setFormData(prev => {
      const has = prev.options.some((x: any) => x.id === o.id);
      const opts = has ? prev.options.filter((x: any) => x.id !== o.id) : [...prev.options, o];
      return { ...prev, options: opts };
    });
  };

  const selectedFiliereIds = formData.filieres.map((f: any) => f.id);
  const filteredOptions = selectedFiliereIds.length
    ? options.filter((o: any) => selectedFiliereIds.includes(o.filiere_id))
    : options;

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.code.trim()) newErrors.code = 'Le code du cours est requis';
    if (!formData.intitule.trim()) newErrors.intitule = "L'intitulé du cours est requis";
    if (!formData.niveau) newErrors.niveau = 'Le niveau est requis';
    if (!formData.semestre) newErrors.semestre = 'Le semestre est requis';
    if (formData.credits < 0 || formData.credits > 30) newErrors.credits = 'Les crédits doivent être entre 0 et 30';
    if (formData.nbHeures < 0 || formData.nbHeures > 200) newErrors.nbHeures = "Le nombre d'heures doit être entre 0 et 200";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      setLoading(true);
      await onSubmit({
        code: formData.code.trim(),
        intitule: formData.intitule.trim(),
        niveau: formData.niveau,
        semestre: formData.semestre,
        credits: formData.credits,
        nbHeures: formData.nbHeures,
        filiere_ids: formData.filieres.map((f: any) => f.id),
        option_ids: formData.options.map((o: any) => o.id),
        enseignant_id: formData.enseignant?.id || undefined,
      });
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la création' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BookOpen className="w-5 h-5 mr-2 text-slate-700" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Code du cours <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => handleChange('code', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.code ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: INF101"
            />
            {errors.code && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.code}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Intitulé du cours <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.intitule}
              onChange={(e) => handleChange('intitule', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.intitule ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: Introduction à l'informatique"
            />
            {errors.intitule && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.intitule}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niveau <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.niveau}
              onChange={(e) => handleChange('niveau', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.niveau ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {errors.niveau && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.niveau}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Semestre <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.semestre}
              onChange={(e) => handleChange('semestre', parseInt(e.target.value))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.semestre ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value="">Sélectionner un semestre</option>
              {semestres.map(s => <option key={s} value={s}>Semestre {s}</option>)}
            </select>
            {errors.semestre && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.semestre}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Crédits et volume horaire */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Award className="w-5 h-5 mr-2 text-slate-700" />
          Crédits et volume horaire
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Crédits</label>
            <input
              type="number"
              value={formData.credits}
              onChange={(e) => handleChange('credits', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.credits ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="3"
              min="0"
              max="30"
            />
            {errors.credits && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.credits}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Heures</label>
            <input
              type="number"
              value={formData.nbHeures}
              onChange={(e) => handleChange('nbHeures', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none ${errors.nbHeures ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="24"
              min="0"
              max="200"
            />
            {errors.nbHeures && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.nbHeures}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Programme */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <User className="w-5 h-5 mr-2 text-slate-700" />
          Programme
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filière(s)</label>
            <div className="border border-gray-300 rounded-lg p-2 max-h-40 overflow-y-auto space-y-1">
              {filieres.map((f: any) => (
                <label key={f.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-50 rounded px-1 py-0.5">
                  <input
                    type="checkbox"
                    checked={selectedFiliereIds.includes(f.id)}
                    onChange={() => toggleFiliere(f)}
                    className="rounded border-gray-300 text-slate-700 focus:ring-slate-400"
                  />
                  <span>{f.nom} ({f.code})</span>
                </label>
              ))}
              {filieres.length === 0 && <p className="text-sm text-gray-500">Aucune filière</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Option(s)</label>
            <div className="border border-gray-300 rounded-lg p-2 max-h-40 overflow-y-auto space-y-1">
              {selectedFiliereIds.length === 0 && (
                <p className="text-sm text-gray-500">Choisissez d'abord une filière</p>
              )}
              {filteredOptions.map((o: any) => (
                <label key={o.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-50 rounded px-1 py-0.5">
                  <input
                    type="checkbox"
                    checked={formData.options.some((x: any) => x.id === o.id)}
                    onChange={() => toggleOption(o)}
                    className="rounded border-gray-300 text-slate-700 focus:ring-slate-400"
                  />
                  <span>{o.nom} ({o.code})</span>
                </label>
              ))}
              {selectedFiliereIds.length > 0 && filteredOptions.length === 0 && (
                <p className="text-sm text-gray-500">Aucune option disponible</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Enseignant</label>
            <select
              value={formData.enseignant?.id?.toString() || ''}
              onChange={(e) => handleChange('enseignant', teachers.find((t: any) => t.id.toString() === e.target.value) || null)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-purple-500 outline-none border-gray-300"
            >
              <option value="">Sélectionner un enseignant</option>
              {teachers.map((t: any) => (
                <option key={t.id} value={t.id.toString()}>{t.prenom} {t.nom} - {t.grade}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {errors.general && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2" />
            <p className="text-slate-700">{errors.general}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 text-white bg-slate-900 border border-transparent rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Enregistrement...' : 'Ajouter le cours'}
        </button>
      </div>
    </form>
  );
}



