import { useEffect } from 'react';

import { Routes, Route, useLocation } from 'react-router-dom';

import {
  Header,
  Footer,
  SkipLink,
  Container,
  PageBackground,
  BottomNav,
} from '@kvenno/shared/components';

import { pageTitle } from './config/pageTitle';
import { ChemistryHub } from './pages/ChemistryHub';
import { ComingSoon } from './pages/ComingSoon';
import { GamesHub } from './pages/GamesHub';
import { Home } from './pages/Home';
import { MyResults } from './pages/MyResults';
import { NotFound } from './pages/NotFound';

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = pageTitle(pathname);
  }, [pathname]);

  return (
    <PageBackground variant="default" className="flex flex-col">
      <SkipLink />
      <Header activeTrack={pathname === '/' ? undefined : 'efnafraedi'} />
      {/* No bottom padding for the phone tab bar here: BottomNav reserves its
          own space after the footer, which is what the bar would otherwise cover. */}
      <main id="main-content" className="flex-1 py-0">
        <Container>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/efnafraedi" element={<ChemistryHub />} />
            {/* A year's page is its list of games. The games' own links back use the second
                address (`games-link-to-hub.test.ts`), so both show it. */}
            <Route path="/efnafraedi/1-ar" element={<GamesHub year="1-ar" />} />
            <Route path="/efnafraedi/2-ar" element={<GamesHub year="2-ar" />} />
            <Route path="/efnafraedi/3-ar" element={<GamesHub year="3-ar" />} />
            <Route path="/efnafraedi/val" element={<ComingSoon track="val" />} />
            <Route path="/efnafraedi/f-bekkir" element={<ComingSoon track="f-bekkir" />} />
            <Route path="/efnafraedi/1-ar/games" element={<GamesHub year="1-ar" />} />
            <Route path="/efnafraedi/2-ar/games" element={<GamesHub year="2-ar" />} />
            <Route path="/efnafraedi/3-ar/games" element={<GamesHub year="3-ar" />} />
            <Route path="/efnafraedi/nidurstodur" element={<MyResults />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Container>
      </main>
      <Footer department={pathname === '/' ? undefined : 'Efnafræðideild'} />
      <BottomNav activeTab={pathname === '/' ? 'home' : 'efnafraedi'} />
    </PageBackground>
  );
}
