import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface CenarioDescarbonizacao {
  id?: string;
  created_at?: string;
  ano_referencia?: number;
  unidade_operacional?: string;
  data_implementacao_cenario?: string;
  identificacao_informante?: string;
  nome_projeto?: string;
  id_planview?: string;
  tipo_iniciativa?: 'capex' | 'opex' | 'outros';
  descricao_projeto?: string;
  impacto_eficiencia_operacional?: boolean;
  impacto_eficiencia_energetica?: boolean;
  impacto_reducao_emissoes_gee?: boolean;
  impacto_alteracao_processo?: boolean;
  impacto_instalacao_equipamentos?: boolean;
  impacto_outros?: boolean;
  setor_projeto?: string;
  insumo_eletricidade?: boolean;
  insumo_gas_natural?: boolean;
  insumo_carvao?: boolean;
  insumo_coque?: boolean;
  insumo_oxigenio?: boolean;
  insumo_ligas?: boolean;
  insumo_cal?: boolean;
  insumo_eletrodos?: boolean;
  insumo_nao_havera_alteracao?: boolean;
  percentual_carbono_ligas?: number;
  unidade_medida?: string;
  valor_pos_projeto?: number;
  consumos?: Record<string, { atual: string; posProjeto: string }>;
  data_implementacao?: string;
  status?: 'rascunho' | 'validado' | 'processado' | 'erro';
}
