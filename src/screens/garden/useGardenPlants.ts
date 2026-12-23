// Les plantes de l'enfant (une par niveau de lecture) et la taille de l'écran, pour la vue des jardins et chaque jardin.
import { useEffect, useState } from 'preact/hooks';
import { useProfile } from '../../socle/app/context';
import { listReadings } from '../../socle/storage';
import type { Plant } from '../hub/garden-layout';
import { readingPlants } from '../hub/useGarden';

export function useGardenPlants(): Plant[] | null {
  const { profile } = useProfile();
  const [plants, setPlants] = useState<Plant[] | null>(null);
  useEffect(() => {
    if (!profile) return undefined;
    let cancelled = false;
    listReadings(profile.id)
      .catch((err) => {
        console.error('garden load failed', err);
        return [];
      })
      .then((records) => !cancelled && setPlants(readingPlants(records, profile)));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);
  return plants;
}
