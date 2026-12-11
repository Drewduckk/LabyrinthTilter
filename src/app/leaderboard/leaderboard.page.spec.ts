import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LeaderboardPage } from './leaderboard.page';

describe('LeaderboardPage', () => {
  it('should create', async () => {
    await TestBed.configureTestingModule({
      imports: [LeaderboardPage],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(LeaderboardPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
