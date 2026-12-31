import { CalendarDays, FileUp } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

const back = <ButtonLink href="#/" variant="ghost">Voltar ao início</ButtonLink>;

export const History = () => (
  <EmptyState icon={CalendarDays} title="Nenhuma cápsula ainda" actions={back}>
    As cápsulas de cada mês serão listadas aqui.
  </EmptyState>
);

export const Import = () => (
  <EmptyState
    icon={FileUp}
    title="Importar histórico"
    actions={
      <ButtonLink href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
        Solicitar meus dados
      </ButtonLink>
    }
  >
    A leitura dos arquivos chega na Etapa 3. O Spotify pode levar dias para enviar os dados, então vale pedir agora o
    “histórico de streaming estendido”.
  </EmptyState>
);

