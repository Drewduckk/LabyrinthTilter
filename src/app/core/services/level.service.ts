import { Injectable, signal } from '@angular/core';

import { DEFAULT_LEVELS } from '../data/default-levels';
import type { Level } from '../models/level.model';
import { supabase } from '../supabase';

import { readCache, writeCache } from './local-cache';

const CACHE_KEY = 'lt.levels.v2';

@Injectable({ providedIn: 'root' })
export class LevelService {
  readonly levels = signal<Level[]>([]);

  private loadPromise?: Promise<void>;

  /** Loads the levels once per app start. */
  load(): Promise<void> {
    this.loadPromise ??= this.fetchLevels();
    return this.loadPromise;
  }

  getById(id: number): Level | undefined {
    return this.levels().find((level) => level.id === id);
  }

  private async fetchLevels(): Promise<void> {
    // Show the saved copy (or the built-in levels) first, then update from Supabase.
    const cached = readCache<Level>(CACHE_KEY);
    this.levels.set(cached.length > 0 ? cached : DEFAULT_LEVELS);

    // READ
    const { data, error } = await supabase
      .from('levels')
      .select('id, name, difficulty, author, map')
      .eq('active', true);
    if (error || data.length === 0) {
      return;
    }
    this.levels.set(data);
    writeCache(CACHE_KEY, data);
  }
}
