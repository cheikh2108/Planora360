'use client';

import { InfoTip } from '@/components/ui/info-tip';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Upload, Trash2, FileSpreadsheet, Users, Loader2, Filter, Building2, MapPin, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';

export default function ParticipantsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [participants, setParticipants] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState<string>('');

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    if (selectedActivityId) {
      loadParticipants(selectedActivityId);
    } else if (!loadingActivities) {
      // Ne mettre loading à false que si on a fini de charger les activités
      setParticipants([]);
      setLoading(false);
    }
  }, [selectedActivityId, loadingActivities]);

  const loadActivities = async () => {
    setLoadingActivities(true);
    try {
      const response = await api.get('/activities?limit=100');
      const activitiesData = response.data.data || [];
      setActivities(activitiesData);

      // Sélectionner automatiquement la première activité si elle existe
      if (activitiesData.length > 0) {
        setSelectedActivityId(activitiesData[0].id);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error('Erreur chargement activités:', error);
      setLoading(false);
    } finally {
      setLoadingActivities(false);
    }
  };

  const loadParticipants = async (activityId: string) => {
    setLoading(true);
    try {
      const response = await api.get(`/participants/activity/${activityId}`);
      setParticipants(response.data || []);
    } catch (error) {
      console.error('Erreur chargement participants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce participant ?')) return;

    try {
      await api.delete(`/participants/${id}`);
      setParticipants(participants.filter((p) => p.id !== id));
    } catch (error) {
      console.error('Erreur suppression participant:', error);
      alert('Erreur lors de la suppression du participant');
    }
  };

  // Valeurs distinctes non vides (insensible à la casse)
  const distinct = (key: 'structure' | 'origin' | 'jobTitle') =>
    new Set(participants.map((p) => (p[key] || '').trim().toLowerCase()).filter(Boolean)).size;

  const stats = {
    total: participants.length,
    structures: distinct('structure'),
    origins: distinct('origin'),
    jobTitles: distinct('jobTitle'),
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 min-h-0">
        <Header
          title="Participants"
          subtitle="Gérez les participants de vos activités"
        />
        <div className="flex items-center justify-center flex-1">
          <Loader2 className="h-8 w-8 animate-spin text-[#2563eb]" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-auto">
      <Header
        title="Participants"
        subtitle={selectedActivityId && participants.length > 0 ? `${stats.total} participant${stats.total > 1 ? 's' : ''}` : 'Gérez les participants de vos activités'}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              icon={<Upload size={16} />}
              onClick={() => router.push('/participants/import')}
              className="hidden sm:flex"
            >
              Importer Excel
            </Button>
            <Button
              icon={<UserPlus size={16} />}
              onClick={() => router.push('/participants/new')}
            >
              <span className="hidden sm:inline">Ajouter</span>
              <span className="sm:hidden">+</span>
            </Button>
          </div>
        }
      />

      <main className="flex-1 px-4 md:px-6 py-6 space-y-5">
        {/* KPI Cards */}
        {selectedActivityId && participants.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Participants', value: stats.total, color: 'text-slate-900', bg: 'bg-white', icon: Users },
              { label: 'Structures', value: stats.structures, color: 'text-blue-700', bg: 'bg-blue-50', icon: Building2 },
              { label: 'Lieux de provenance', value: stats.origins, color: 'text-emerald-700', bg: 'bg-emerald-50', icon: MapPin },
              { label: 'Fonctions', value: stats.jobTitles, color: 'text-violet-700', bg: 'bg-violet-50', icon: Briefcase },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div key={idx} className={cn('rounded-2xl border border-slate-200 p-4 flex flex-col gap-2', stat.bg)}>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">{stat.label}</p>
                    <Icon size={14} className="text-slate-600" />
                  </div>
                  <p className={cn('text-2xl md:text-3xl font-bold tabular-nums', stat.color)}>{stat.value}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Filtre par activité */}
        {activities.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter size={14} className="text-slate-600" />
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Filtres</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-900 whitespace-nowrap">
                Activité :
              </label>
              <Select value={selectedActivityId} onValueChange={setSelectedActivityId}>
                <SelectTrigger className="w-full max-w-md h-9">
                  <SelectValue placeholder="Sélectionnez une activité" />
                </SelectTrigger>
                <SelectContent>
                  {activities.map((activity) => (
                    <SelectItem key={activity.id} value={activity.id}>
                      {activity.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* Liste des participants */}
        {participants.length === 0 ? (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <Users className="h-8 w-8 text-slate-600" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-slate-900">
                Aucun participant
              </h3>
              <p className="mb-6 text-sm text-slate-600">
                {selectedActivityId
                  ? "Cette activité n'a pas encore de participants"
                  : "Sélectionnez une activité pour voir ses participants"}
              </p>
              {selectedActivityId && (
                <Button
                  icon={<UserPlus size={16} />}
                  onClick={() => router.push('/participants/new')}
                >
                  Ajouter un participant
                </Button>
              )}
            </div>

            {/* Format attendu */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={14} className="text-slate-600" />
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                    Format du Fichier Excel
                  </p>
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-600 mb-4">
                  Une ligne par participant. Seuls <strong>Prénom</strong> et <strong>Nom</strong> sont obligatoires ; l&apos;ordre des colonnes n&apos;a pas d&apos;importance.
                </p>
                <div className="space-y-3">
                  {[
                    ['Prénom *', 'Prénom du participant'],
                    ['Nom *', 'Nom du participant'],
                    ['Fonction', 'Ex : Chargé de suivi, Infirmière, Enseignant'],
                    ['Structure', 'Ex : Mairie de Kolda, ONG, Poste de santé'],
                    ['Lieu de provenance', 'Commune, département ou région d’origine'],
                    ['Téléphone', 'Facultatif'],
                  ].map(([col, desc]) => (
                    <div key={col} className="flex items-start gap-3 text-sm">
                      <div className="w-36 shrink-0 font-medium text-slate-900">{col}</div>
                      <div className="text-slate-600">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={14} className="text-slate-600" />
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                  Liste des Participants
                </p>
              </div>
              <span className="text-xs tabular-nums text-slate-600">{participants.length}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      Participant
                    </th>
                    <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      Fonction
                    </th>
                    <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      <span className="inline-flex items-center gap-1.5">Structure <InfoTip term="participant.structure" /></span>
                    </th>
                    <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      <span className="inline-flex items-center gap-1.5">Lieu de provenance <InfoTip term="participant.origin" /></span>
                    </th>
                    <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      Téléphone
                    </th>
                    <th className="px-5 py-3 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {participants.map((participant) => (
                    <tr key={participant.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4 text-sm font-medium text-slate-900 whitespace-nowrap">{participant.firstName} {participant.lastName}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{participant.jobTitle || <span className="text-slate-400">—</span>}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{participant.structure || <span className="text-slate-400">—</span>}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{participant.origin || <span className="text-slate-400">—</span>}</td>
                      <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap tabular-nums">{participant.phone || <span className="text-slate-400">—</span>}</td>
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => handleDelete(participant.id)}
                          aria-label={`Supprimer ${participant.firstName} ${participant.lastName}`}
                          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Total */}
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
              <span className="text-sm font-medium text-slate-700">
                Total : {participants.length} participant{participants.length > 1 ? 's' : ''}
                {stats.structures > 0 && ` · ${stats.structures} structure${stats.structures > 1 ? 's' : ''}`}
                {stats.origins > 0 && ` · ${stats.origins} lieu${stats.origins > 1 ? 'x' : ''} de provenance`}
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
