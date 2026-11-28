import { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

export interface MaterialItem {
  id: string;
  title: string;
  url: string;
  storagePath?: string;
  isBuiltin?: boolean;
  builtinKey?: string;
}

const pdfModules = import.meta.glob('../assets/documentos/pdf/*.pdf', { as: 'url', eager: true }) as Record<string, string>;

const formatFileName = (raw: string) =>
  raw
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const BUILTIN_MATERIALS: MaterialItem[] = Object.entries(pdfModules).map(([path, url]) => {
  const key = path.split('/').pop()?.replace(/\.pdf$/i, '') || path;
  return {
    id: `builtin:${key}`,
    title: formatFileName(key),
    url,
    isBuiltin: true,
    builtinKey: key,
  };
});

export function useMaterials() {
  const [materials, setMaterials] = useState<MaterialItem[]>(BUILTIN_MATERIALS);
  const [loading, setLoading] = useState(true);

  const refetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const [snap, hiddenSnap] = await Promise.all([
        getDocs(collection(db, 'materials')),
        getDoc(doc(db, 'materials_config', 'hidden')).catch(() => null),
      ]);

      const hiddenKeys: string[] =
        hiddenSnap && hiddenSnap.exists() && Array.isArray(hiddenSnap.data()?.hiddenKeys)
          ? hiddenSnap.data().hiddenKeys
          : [];

      const visibleBuiltins = BUILTIN_MATERIALS.filter(
        (m) => m.builtinKey && !hiddenKeys.includes(m.builtinKey)
      );

      const customMaterials: MaterialItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title || 'Material em PDF',
          url: data.url || '',
          storagePath: data.storagePath,
          isBuiltin: false,
        };
      });

      setMaterials([...visibleBuiltins, ...customMaterials]);
    } catch (err) {
      console.error('Erro ao buscar materiais no Firebase:', err);
      setMaterials(BUILTIN_MATERIALS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetchMaterials();
  }, [refetchMaterials]);

  return { materials, loading, refetchMaterials };
}
