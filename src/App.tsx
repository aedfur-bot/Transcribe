import { useRoute } from './router';
import Home from './screens/Home';
import InspectionFormScreen from './screens/InspectionFormScreen';
import ChecklistScreen from './screens/ChecklistScreen';
import SummaryScreen from './screens/SummaryScreen';

export default function App() {
  const route = useRoute();
  switch (route.name) {
    case 'home':
      return <Home />;
    case 'new':
      return <InspectionFormScreen />;
    case 'edit':
      return <InspectionFormScreen id={route.id} key={route.id} />;
    case 'checklist':
      return <ChecklistScreen id={route.id} focus={route.focus} key={route.id} />;
    case 'summary':
      return <SummaryScreen id={route.id} key={route.id} />;
  }
}
