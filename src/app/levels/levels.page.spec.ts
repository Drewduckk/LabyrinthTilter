import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LevelsPage } from './levels.page';

describe('LevelsPage', () => {
  it('should create', async () => {
    await TestBed.configureTestingModule({
      imports: [LevelsPage],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(LevelsPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
