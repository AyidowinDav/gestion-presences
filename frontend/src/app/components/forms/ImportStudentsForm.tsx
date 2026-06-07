import { useState } from 'react';
import { Upload, Download, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import apiService, { Filiere } from '../../services/api';

interface ImportStudentsFormProps {
  filieres: Filiere[];
  onClose: () => void;
  onDone: () => void;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function ImportStudentsForm({ filieres, onClose, onDone }: ImportStudentsFormProps) {
  const [filiereId, setFiliereId] = useState('');
  const [niveau, setNiveau] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[]; message: string } | null>(null);

  const downloadTemplate = () => {
    const csv = 'matricule;nom;prenom;niveau;option\n;ADJOVI;Jean Paul;L1;SI\n;KETOH;Marie;L1;SIL\n';
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'modele_etudiants.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setResult(null);
    if (!filiereId) { setError('Sélectionnez une filière.'); return; }
    if (!file) { setError('Choisissez un fichier CSV.'); return; }
    try {
      setLoading(true);
      const res = await apiService.importEtudiants(parseInt(filiereId), file, niveau ? { niveau } : undefined);
      setResult(res);
      onDone();
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'import");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <p className="font-medium mb-1 flex items-center"><FileText className="w-4 h-4 mr-1" /> Format attendu (CSV)</p>
        <p>Colonnes : <code>matricule ; nom ; prenom ; niveau ; option</code>. Le matricule et l'option sont facultatifs.
          L'option peut être un code (SI, SIL…) ou son nom. Le niveau du fichier prime ; sinon celui choisi ci-dessous.</p>
        <button type="button" onClick={downloadTemplate} className="mt-2 inline-flex items-center text-blue-700 hover:underline font-medium">
          <Download className="w-4 h-4 mr-1" /> Télécharger un modèle
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Filière <span className="text-slate-500">*</span></label>
          <select
            value={filiereId}
            onChange={(e) => setFiliereId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 outline-none">
            <option value="">Sélectionner une filière</option>
            {filieres.map(f => <option key={f.id} value={f.id}>{f.nom} ({f.code})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Niveau par défaut</label>
          <select
            value={niveau}
            onChange={(e) => setNiveau(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 outline-none">
            <option value="">— (utiliser la colonne du fichier)</option>
            {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Fichier CSV <span className="text-slate-500">*</span></label>
        <input
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white hover:file:bg-slate-800 cursor-pointer border border-gray-300 rounded-lg" />
        {file && <p className="text-xs text-gray-500 mt-1">{file.name}</p>}
      </div>

      {error && (
        <div className="flex items-center text-slate-700 text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />{error}
        </div>
      )}

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm text-emerald-800">
          <p className="flex items-center font-medium"><CheckCircle className="w-4 h-4 mr-1" />{result.message}</p>
          {result.errors?.length > 0 && (
            <ul className="mt-2 list-disc list-inside text-amber-700">
              {result.errors.map((er, i) => <li key={i}>{er}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
        <button type="button" onClick={onClose}
          className="px-5 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          {result ? 'Fermer' : 'Annuler'}
        </button>
        {!result && (
          <button type="submit" disabled={loading}
            className="inline-flex items-center px-5 py-2 text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50">
            <Upload className="w-4 h-4 mr-2" />{loading ? 'Import en cours…' : 'Importer'}
          </button>
        )}
      </div>
    </form>
  );
}
