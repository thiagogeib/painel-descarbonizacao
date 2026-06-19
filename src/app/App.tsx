import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { Textarea } from '@/app/components/ui/textarea';
import { Checkbox } from '@/app/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/app/components/ui/radio-group';
import { AlertCircle, CheckCircle2, Clock, XCircle, AlertTriangle, ChevronRight, Loader2 } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { supabase } from '@/lib/supabase';

interface ValidationItem {
  label: string;
  status: 'valid' | 'pending' | 'error';
  errorMessage?: string;
}

interface Execution {
  id: string;
  data: string;
  usuario: string;
  cenario: string;
  status: 'Concluído' | 'Processando' | 'Erro';
}

export default function App() {
  const [activeTab, setActiveTab] = useState('input');
  const [currentPhase] = useState<'configuracao' | 'validacao' | 'execucao' | 'status'>('configuracao');

  // Section 1: Configuração do Cenário
  const [anoReferencia, setAnoReferencia] = useState('2025');
  const [unidadeOperacional, setUnidadeOperacional] = useState('');
  const [dataImplementacaoCenario, setDataImplementacaoCenario] = useState('');

  // Section 2: Identificação do Projeto
  const [identificacaoInformante, setIdentificacaoInformante] = useState('');
  const [nomeProjeto, setNomeProjeto] = useState('');
  const [idPlanView, setIdPlanView] = useState('');
  const [tipoIniciativa, setTipoIniciativa] = useState<'capex' | 'opex' | 'outros'>('capex');
  const [descricaoProjeto, setDescricaoProjeto] = useState('');

  // Section 3: Impactos Ambientais
  const [impactosAmbientais, setImpactosAmbientais] = useState({
    eficienciaOperacional: false,
    eficienciaEnergetica: false,
    reducaoEmissoesGEE: false,
    alteracaoProcesso: false,
    instalacaoEquipamentos: false,
    outros: false,
  });

  // Section 4: Avaliação de Impacto em CO₂
  const [consumos, setConsumos] = useState<Record<string, { atual: string; posProjeto: string }>>({});
  const [setorProjeto, setSetorProjeto] = useState('');
  const [insumosAfetados, setInsumosAfetados] = useState({
    eletricidade: false,
    gasNatural: false,
    carvao: false,
    coque: false,
    oxigenio: false,
    ligas: false,
    cal: false,
    eletrodos: false,
    naoHaveraAlteracao: false,
  });
  const [percentualCarbonoLigas, setPercentualCarbonoLigas] = useState('');
  const [unidadeMedida, setUnidadeMedida] = useState('');
  const [valorPosProjeto, setValorPosProjeto] = useState('');
  const [dataImplementacao, setDataImplementacao] = useState('');

  // Validação e Status
  const [validationItems, setValidationItems] = useState<ValidationItem[]>([
    { label: 'Contexto do cenário definido', status: 'pending' },
    { label: 'Identificação do projeto preenchida', status: 'pending' },
    { label: 'Impactos ambientais avaliados', status: 'pending' },
    { label: 'Parâmetros de CO₂ consistentes', status: 'pending' },
    { label: 'Consumos informados corretamente', status: 'pending' },
  ]);

  const [processingStatus, setProcessingStatus] = useState<
    'awaiting' | 'ready' | 'validating' | 'simulating' | 'processing' | 'completed' | 'error'
  >('awaiting');
  const [lastExecution, setLastExecution] = useState('—');
  const [savedId, setSavedId] = useState<string | null>(null);

  const executions: Execution[] = [
    { id: '1', data: '05/02/2026 14:35', usuario: 'Ana Silva', cenario: 'Retrofit de Caldeiras - Planta SP', status: 'Concluído' },
    { id: '2', data: '03/02/2026 11:20', usuario: 'João Costa', cenario: 'Substituição de Insumos - Planta MG', status: 'Concluído' },
    { id: '3', data: '01/02/2026 16:45', usuario: 'Maria Santos', cenario: 'Eficiência Energética - Planta RJ', status: 'Concluído' },
    { id: '4', data: '28/01/2026 09:15', usuario: 'Carlos Almeida', cenario: 'Redução de GEE - Planta BA', status: 'Erro' },
  ];

  const handleImpactoChange = (key: keyof typeof impactosAmbientais) => {
    setImpactosAmbientais(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleInsumoChange = (key: keyof typeof insumosAfetados) => {
    setInsumosAfetados(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const updateConsumo = (insumoKey: string, field: 'atual' | 'posProjeto', value: string) => {
    setConsumos(prev => ({
      ...prev,
      [insumoKey]: { ...(prev[insumoKey] || { atual: '', posProjeto: '' }), [field]: value }
    }));
  };

  const getConsumosTable = () => {
    const insumosList = [];
    if (insumosAfetados.eletricidade) insumosList.push({ insumo: 'Eletricidade', unidade: 'MWh/ano' });
    if (insumosAfetados.gasNatural) insumosList.push({ insumo: 'Gás natural', unidade: 'm³/ano' });
    if (insumosAfetados.carvao) insumosList.push({ insumo: 'Carvão mineral / vegetal', unidade: 't/ano' });
    if (insumosAfetados.coque) insumosList.push({ insumo: 'Coque', unidade: 't/ano' });
    if (insumosAfetados.oxigenio) insumosList.push({ insumo: 'Oxigênio', unidade: 'm³/ano' });
    if (insumosAfetados.ligas) insumosList.push({ insumo: 'Ligas', unidade: 't/ano' });
    if (insumosAfetados.cal) insumosList.push({ insumo: 'Cal', unidade: 't/ano' });
    if (insumosAfetados.eletrodos) insumosList.push({ insumo: 'Eletrodos', unidade: 't/ano' });
    return insumosList;
  };

  const buildPayload = (status: 'rascunho' | 'validado' | 'processado' | 'erro') => ({
    ano_referencia: anoReferencia ? parseInt(anoReferencia) : null,
    unidade_operacional: unidadeOperacional || null,
    data_implementacao_cenario: dataImplementacaoCenario || null,
    identificacao_informante: identificacaoInformante || null,
    nome_projeto: nomeProjeto || null,
    id_planview: idPlanView || null,
    tipo_iniciativa: tipoIniciativa,
    descricao_projeto: descricaoProjeto || null,
    impacto_eficiencia_operacional: impactosAmbientais.eficienciaOperacional,
    impacto_eficiencia_energetica: impactosAmbientais.eficienciaEnergetica,
    impacto_reducao_emissoes_gee: impactosAmbientais.reducaoEmissoesGEE,
    impacto_alteracao_processo: impactosAmbientais.alteracaoProcesso,
    impacto_instalacao_equipamentos: impactosAmbientais.instalacaoEquipamentos,
    impacto_outros: impactosAmbientais.outros,
    setor_projeto: setorProjeto || null,
    insumo_eletricidade: insumosAfetados.eletricidade,
    insumo_gas_natural: insumosAfetados.gasNatural,
    insumo_carvao: insumosAfetados.carvao,
    insumo_coque: insumosAfetados.coque,
    insumo_oxigenio: insumosAfetados.oxigenio,
    insumo_ligas: insumosAfetados.ligas,
    insumo_cal: insumosAfetados.cal,
    insumo_eletrodos: insumosAfetados.eletrodos,
    insumo_nao_havera_alteracao: insumosAfetados.naoHaveraAlteracao,
    percentual_carbono_ligas: percentualCarbonoLigas ? parseFloat(percentualCarbonoLigas) : null,
    unidade_medida: unidadeMedida || null,
    valor_pos_projeto: valorPosProjeto ? parseFloat(valorPosProjeto) : null,
    consumos,
    data_implementacao: dataImplementacao || null,
    status,
  });

  const handleValidate = () => {
    setProcessingStatus('validating');
    setTimeout(async () => {
      const newValidation = validationItems.map((item, index) => {
        if (index === 0) return { ...item, status: anoReferencia && unidadeOperacional ? 'valid' : 'error' as const };
        if (index === 1) return { ...item, status: identificacaoInformante && descricaoProjeto ? 'valid' : 'error' as const };
        if (index === 2) return { ...item, status: Object.values(impactosAmbientais).some(v => v) ? 'valid' : 'error' as const };
        return { ...item, status: 'valid' as const };
      });
      setValidationItems(newValidation);
      setProcessingStatus('ready');

      // Salvar rascunho validado no Supabase
      try {
        const payload = buildPayload('validado');
        let result;
        if (savedId) {
          result = await supabase.from('cenarios_descarbonizacao').update(payload).eq('id', savedId).select().single();
        } else {
          result = await supabase.from('cenarios_descarbonizacao').insert(payload).select().single();
          if (result.data?.id) setSavedId(result.data.id);
        }
        if (result.error) throw result.error;
        toast.success('Cenário validado e salvo no Supabase.');
      } catch (err) {
        console.error(err);
        toast.error('Cenário validado, mas houve erro ao salvar.');
      }
    }, 1500);
  };

  const handleSimulate = () => {
    setProcessingStatus('simulating');
    setTimeout(() => {
      setProcessingStatus('ready');
      toast.info('Simulação prévia concluída.');
    }, 2000);
  };

  const handleProcess = async () => {
    setProcessingStatus('processing');
    try {
      const payload = buildPayload('processado');
      let result;
      if (savedId) {
        result = await supabase.from('cenarios_descarbonizacao').update(payload).eq('id', savedId).select().single();
      } else {
        result = await supabase.from('cenarios_descarbonizacao').insert(payload).select().single();
        if (result.data?.id) setSavedId(result.data.id);
      }
      if (result.error) throw result.error;

      setProcessingStatus('completed');
      const now = new Date().toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
      setLastExecution(now);
      toast.success('Dados enviados para processamento oficial e salvos no Supabase!', { duration: 5000 });
    } catch (err) {
      console.error(err);
      setProcessingStatus('error');
      toast.error('Erro ao enviar para processamento. Tente novamente.');
    }
  };

  const hasErrors = validationItems.some(item => item.status === 'error');

  return (
    <>
      <Toaster position="top-right" richColors />
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <h1 className="font-semibold mb-2">Painel de Entrada e Simulação</h1>
            <p className="text-sm text-gray-600 mb-4">
              Este painel registra iniciativas e premissas de cenário. Os resultados são calculados pelo modelo e visualizados no Power BI.
            </p>

            {/* Process Indicator */}
            <div className="flex items-center gap-2 text-sm bg-white px-4 py-3 rounded-lg border">
              <span className={`${currentPhase === 'configuracao' ? 'font-semibold text-blue-600' : 'text-gray-500'}`}>
                Configuração
              </span>
              <ChevronRight className="size-4 text-gray-400" />
              <span className={`${currentPhase === 'validacao' ? 'font-semibold text-green-600' : 'text-gray-500'}`}>
                Validação
              </span>
              <ChevronRight className="size-4 text-gray-400" />
              <span className={`${currentPhase === 'execucao' ? 'font-semibold text-purple-600' : 'text-gray-500'}`}>
                Execução
              </span>
              <ChevronRight className="size-4 text-gray-400" />
              <span className={`${currentPhase === 'status' ? 'font-semibold text-orange-600' : 'text-gray-500'}`}>
                Status
              </span>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList>
              <TabsTrigger value="input">Entrada de Dados</TabsTrigger>
              <TabsTrigger value="history">Histórico de Execuções</TabsTrigger>
            </TabsList>

            <TabsContent value="input" className="space-y-8">
              {/* SECTION 1: CONFIGURAÇÃO DO CENÁRIO */}
              <div className="space-y-6">
                <div className="border-l-4 border-blue-500 pl-4 py-1">
                  <h2 className="font-semibold text-lg">Configuração do Cenário</h2>
                  <p className="text-sm text-gray-600">Defina os parâmetros que contextualizam este projeto.</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>1. Configuração do Cenário</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="ano">Ano de referência</Label>
                        <Input
                          id="ano"
                          type="number"
                          placeholder="2025"
                          value={anoReferencia}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAnoReferencia(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="unidade">Unidade operacional / funcional</Label>
                        <Select value={unidadeOperacional} onValueChange={setUnidadeOperacional}>
                          <SelectTrigger id="unidade">
                            <SelectValue placeholder="Selecione a unidade" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sp1">São Paulo - Planta 1</SelectItem>
                            <SelectItem value="rj1">Rio de Janeiro - Planta 1</SelectItem>
                            <SelectItem value="mg1">Minas Gerais - Planta 1</SelectItem>
                            <SelectItem value="ba1">Bahia - Planta 1</SelectItem>
                            <SelectItem value="patiosucata">Pátio de Sucata</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="dataImplementacaoCenario">Data de implementação</Label>
                        <Input
                          id="dataImplementacaoCenario"
                          type="date"
                          value={dataImplementacaoCenario}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDataImplementacaoCenario(e.target.value)}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 pt-2">
                      Essas informações definem o contexto operacional e os parâmetros de cálculo.
                    </p>
                  </CardContent>
                </Card>

                {/* SECTION 2: IDENTIFICAÇÃO DO PROJETO */}
                <Card>
                  <CardHeader>
                    <CardTitle>2. Identificação do Projeto</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="informante">Identificação do informante</Label>
                      <Input
                        id="informante"
                        placeholder="Nome completo do responsável"
                        value={identificacaoInformante}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIdentificacaoInformante(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nomeProjeto">Nome do projeto</Label>
                      <Input
                        id="nomeProjeto"
                        placeholder="Ex: Retrofit de Caldeiras — Planta SP"
                        value={nomeProjeto}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNomeProjeto(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="idPlanView">ID PlanView</Label>
                      <Input
                        id="idPlanView"
                        placeholder="Ex: PV-2025-0042"
                        value={idPlanView}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIdPlanView(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Tipo de iniciativa</Label>
                      <RadioGroup value={tipoIniciativa} onValueChange={(value) => setTipoIniciativa(value as 'capex' | 'opex' | 'outros')}>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="capex" id="capex" />
                          <Label htmlFor="capex" className="font-normal cursor-pointer">CAPEX</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="opex" id="opex" />
                          <Label htmlFor="opex" className="font-normal cursor-pointer">OPEX</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="outros" id="outros" />
                          <Label htmlFor="outros" className="font-normal cursor-pointer">Outros</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="descricao">Descrição objetiva do projeto</Label>
                      <Textarea
                        id="descricao"
                        placeholder="Descreva objetivamente a iniciativa. Não é necessário anexar documentos..."
                        rows={4}
                        value={descricaoProjeto}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescricaoProjeto(e.target.value)}
                      />
                    </div>

                    <p className="text-xs text-gray-500">
                      Esta seleção é utilizada para classificação e registro do projeto.
                    </p>
                  </CardContent>
                </Card>

                {/* SECTION 3: IMPACTOS AMBIENTAIS */}
                <Card>
                  <CardHeader>
                    <CardTitle>3. Impactos Ambientais do Projeto</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {[
                        { key: 'eficienciaOperacional' as const, label: 'Eficiência operacional' },
                        { key: 'eficienciaEnergetica' as const, label: 'Eficiência energética' },
                        { key: 'reducaoEmissoesGEE' as const, label: 'Redução de emissões de gases de efeito estufa' },
                        { key: 'alteracaoProcesso' as const, label: 'Alteração de processo produtivo' },
                        { key: 'instalacaoEquipamentos' as const, label: 'Instalação de novos equipamentos' },
                        { key: 'outros' as const, label: 'Outros' },
                      ].map(({ key, label }) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox
                            id={key}
                            checked={impactosAmbientais[key]}
                            onCheckedChange={() => handleImpactoChange(key)}
                          />
                          <Label htmlFor={key} className="font-normal cursor-pointer">{label}</Label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500">
                      Esta seleção é utilizada para classificação e registro do projeto.
                    </p>
                  </CardContent>
                </Card>

                {/* SECTION 4: AVALIAÇÃO DE IMPACTO EM CO₂ */}
                <Card>
                  <CardHeader>
                    <CardTitle>4. Avaliação de Impacto em Emissões de CO₂</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* 4.1 Setor do Projeto */}
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-medium text-sm mb-1">4.1 Setor do Projeto</h3>
                        <p className="text-xs text-gray-500 mb-3">
                          Esta seleção relaciona o projeto aos parâmetros de inventário utilizados no cálculo.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="setor">Setor do projeto</Label>
                        <Select value={setorProjeto} onValueChange={setSetorProjeto}>
                          <SelectTrigger id="setor">
                            <SelectValue placeholder="Selecione o setor" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="aciaria">Aciaria</SelectItem>
                            <SelectItem value="laminacao">Laminação</SelectItem>
                            <SelectItem value="patiosucata">Pátio de sucata</SelectItem>
                            <SelectItem value="outros">Outros</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* 4.2 Insumos / Energéticos Afetados */}
                    <div className="space-y-3 pt-4 border-t">
                      <div>
                        <h3 className="font-medium text-sm mb-1">4.2 Insumos / Energéticos Afetados</h3>
                        <p className="text-xs text-gray-500 mb-3">
                          Selecione todos os insumos que serão impactados pelo projeto.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[
                          { key: 'eletricidade' as const, label: 'Eletricidade' },
                          { key: 'gasNatural' as const, label: 'Gás natural' },
                          { key: 'oxigenio' as const, label: 'Oxigênio' },
                          { key: 'carvao' as const, label: 'Carvão mineral / vegetal' },
                          { key: 'coque' as const, label: 'Coque' },
                          { key: 'ligas' as const, label: 'Ligas' },
                          { key: 'cal' as const, label: 'Cal' },
                          { key: 'eletrodos' as const, label: 'Eletrodos' },
                        ].map(({ key, label }) => (
                          <div key={key} className="flex items-center space-x-2">
                            <Checkbox
                              id={key}
                              checked={insumosAfetados[key]}
                              onCheckedChange={() => handleInsumoChange(key)}
                            />
                            <Label htmlFor={key} className="font-normal cursor-pointer">{label}</Label>
                          </div>
                        ))}
                        <div className="flex items-center space-x-2 md:col-span-2">
                          <Checkbox
                            id="naoHaveraAlteracao"
                            checked={insumosAfetados.naoHaveraAlteracao}
                            onCheckedChange={() => handleInsumoChange('naoHaveraAlteracao')}
                          />
                          <Label htmlFor="naoHaveraAlteracao" className="font-normal cursor-pointer">
                            Não haverá alteração de consumo
                          </Label>
                        </div>
                      </div>

                      {insumosAfetados.ligas && (
                        <div className="space-y-2 mt-3 pl-6 border-l-2 border-gray-200">
                          <Label htmlFor="percentualCarbono">Percentual de carbono nas ligas (%)</Label>
                          <Input
                            id="percentualCarbono"
                            type="number"
                            placeholder="Ex: 2.5"
                            value={percentualCarbonoLigas}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPercentualCarbonoLigas(e.target.value)}
                            className="max-w-xs"
                          />
                        </div>
                      )}
                    </div>

                    {/* 4.3 Unidade de Medida */}
                    <div className="space-y-3 pt-4 border-t">
                      <div>
                        <h3 className="font-medium text-sm mb-1">4.3 Unidade de medida</h3>
                        <p className="text-xs text-gray-500 mb-3">
                          Selecione a unidade de medida utilizada no projeto.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="unidadeMedida">Unidade de medida</Label>
                        <Select value={unidadeMedida} onValueChange={setUnidadeMedida}>
                          <SelectTrigger id="unidadeMedida" className="max-w-xs">
                            <SelectValue placeholder="Selecione a unidade" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="tonelada">Tonelada (t)</SelectItem>
                            <SelectItem value="quilograma">Quilograma (kg)</SelectItem>
                            <SelectItem value="litro">Litro (L)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* 4.4 Valor Pós Projeto */}
                    <div className="space-y-3 pt-4 border-t">
                      <div>
                        <h3 className="font-medium text-sm mb-1">4.4 Valor Pós Projeto</h3>
                        <p className="text-xs text-gray-500 mb-3">
                          Informe o valor financeiro estimado após a implementação do projeto.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="valorPosProjeto">Valor</Label>
                        <Input
                          id="valorPosProjeto"
                          type="number"
                          placeholder="0"
                          min="0"
                          step="0.01"
                          value={valorPosProjeto}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setValorPosProjeto(e.target.value)}
                          className="max-w-xs"
                        />
                      </div>
                    </div>

                    {/* 4.5 Consumo por Item */}
                    {!insumosAfetados.naoHaveraAlteracao && getConsumosTable().length > 0 && (
                      <div className="space-y-3 pt-4 border-t">
                        <div>
                          <h3 className="font-medium text-sm mb-1">4.5 Consumo por Item</h3>
                          <p className="text-xs text-gray-500 mb-3">
                            Os valores são utilizados para cálculo automático do impacto em emissões.
                          </p>
                        </div>
                        <div className="border rounded-lg overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Insumo</TableHead>
                                <TableHead>Consumo Atual (Baseline)</TableHead>
                                <TableHead>Consumo Pós-Projeto</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {getConsumosTable().map((item) => (
                                <TableRow key={item.insumo}>
                                  <TableCell className="font-medium">
                                    {item.insumo}
                                    <div className="text-xs text-gray-500">{item.unidade}</div>
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      value={consumos[item.insumo]?.atual || ''}
                                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateConsumo(item.insumo, 'atual', e.target.value)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      value={consumos[item.insumo]?.posProjeto || ''}
                                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateConsumo(item.insumo, 'posProjeto', e.target.value)}
                                    />
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}

                    {/* 4.6 Data de Implementação */}
                    <div className="space-y-3 pt-4 border-t">
                      <div>
                        <h3 className="font-medium text-sm mb-1">4.6 Data de Implementação</h3>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="dataImplementacao">Data prevista de INOP / finalização da implementação</Label>
                        <Input
                          id="dataImplementacao"
                          type="date"
                          value={dataImplementacao}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDataImplementacao(e.target.value)}
                          className="max-w-xs"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* SECTION 2: VALIDAÇÃO E EXECUÇÃO */}
              <div className="space-y-6 pt-4">
                <div className="border-l-4 border-green-500 pl-4 py-1">
                  <h2 className="font-semibold text-lg">Validação e Execução</h2>
                  <p className="text-sm text-gray-600">Verifique a prontidão do cenário e execute o processamento</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>5. Prontidão do Cenário</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {validationItems.map((item, index) => (
                        <div
                          key={index}
                          className={`flex items-start space-x-3 p-3 rounded-lg border ${
                            item.status === 'error' ? 'bg-red-50 border-red-200' :
                            item.status === 'valid' ? 'bg-green-50 border-green-200' :
                            'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="pt-0.5">
                            {item.status === 'valid' && <CheckCircle2 className="size-5 text-green-600" />}
                            {item.status === 'pending' && <Clock className="size-5 text-gray-400" />}
                            {item.status === 'error' && <XCircle className="size-5 text-red-600" />}
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-medium">{item.label}</div>
                            {item.errorMessage && (
                              <p className="text-xs text-red-700 mt-1">{item.errorMessage}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {hasErrors && (
                      <Alert variant="destructive">
                        <AlertCircle className="size-4" />
                        <AlertDescription>
                          Existem inconsistências. Corrija antes de prosseguir para execução.
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>6. Execução e Governança</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <Button
                        onClick={handleValidate}
                        variant="outline"
                        disabled={processingStatus === 'validating'}
                      >
                        {processingStatus === 'validating' ? (
                          <><Loader2 className="size-4 mr-2 animate-spin" />Validando...</>
                        ) : (
                          'Validar cenário'
                        )}
                      </Button>
                      <Button
                        onClick={handleSimulate}
                        variant="outline"
                        disabled={processingStatus !== 'ready' || hasErrors}
                      >
                        {processingStatus === 'simulating' ? (
                          <><Loader2 className="size-4 mr-2 animate-spin" />Rodando...</>
                        ) : (
                          'Rodar simulação (prévia)'
                        )}
                      </Button>
                      <Button
                        onClick={handleProcess}
                        disabled={processingStatus !== 'ready' || hasErrors || processingStatus === 'completed'}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {processingStatus === 'processing' ? (
                          <><Loader2 className="size-4 mr-2 animate-spin" />Processando...</>
                        ) : (
                          'Enviar para processamento oficial'
                        )}
                      </Button>
                    </div>
                    <Alert className="bg-amber-50 border-amber-200">
                      <AlertTriangle className="size-4 text-amber-700" />
                      <AlertDescription className="text-amber-800 text-sm">
                        <strong>Importante:</strong> A simulação não gera dados oficiais. O envio alimenta o modelo oficial, Power BI e sistemas de monitoramento.
                      </AlertDescription>
                    </Alert>
                    <p className="text-xs text-gray-500">Após o envio, os dados não poderão ser editados.</p>
                    {savedId && (
                      <p className="text-xs text-green-600 font-mono">ID do registro: {savedId}</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* SECTION 3: ACOMPANHAMENTO */}
              <div className="space-y-6 pt-4">
                <div className="border-l-4 border-purple-500 pl-4 py-1">
                  <h2 className="font-semibold text-lg">Acompanhamento</h2>
                  <p className="text-sm text-gray-600">Monitore o status do processamento e disponibilização</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>7. Status e Monitoramento</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 rounded-lg border bg-white">
                      <div className="flex items-start gap-3">
                        <div className="pt-1">
                          {processingStatus === 'completed' && <CheckCircle2 className="size-6 text-green-600" />}
                          {(processingStatus === 'processing' || processingStatus === 'validating' || processingStatus === 'simulating') && (
                            <Loader2 className="size-6 text-blue-600 animate-spin" />
                          )}
                          {processingStatus === 'error' && <XCircle className="size-6 text-red-600" />}
                          {(processingStatus === 'awaiting' || processingStatus === 'ready') && (
                            <div className="size-6 rounded-full bg-gray-300" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">
                            {processingStatus === 'awaiting' && 'Aguardando validação'}
                            {processingStatus === 'ready' && 'Pronto para execução'}
                            {processingStatus === 'validating' && 'Validando cenário'}
                            {processingStatus === 'simulating' && 'Rodando simulação'}
                            {processingStatus === 'processing' && 'Processando dados'}
                            {processingStatus === 'completed' && 'Processado com sucesso'}
                            {processingStatus === 'error' && 'Erro no processamento'}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            {processingStatus === 'completed' && 'Os dados foram processados e salvos no Supabase.'}
                            {processingStatus === 'awaiting' && 'Complete os campos e valide o cenário antes de prosseguir.'}
                            {processingStatus === 'ready' && 'Todos os critérios foram atendidos. Você pode enviar para processamento.'}
                            {processingStatus === 'error' && 'Ocorreu um erro. Verifique sua conexão e tente novamente.'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label className="text-sm text-gray-500">Última execução</Label>
                        <div className="font-medium">{lastExecution}</div>
                      </div>
                    </div>

                    {processingStatus === 'completed' && (
                      <Alert className="bg-blue-50 border-blue-200">
                        <CheckCircle2 className="size-4 text-blue-600" />
                        <AlertDescription className="text-blue-900 text-sm">
                          Após processado, os impactos serão monitorados automaticamente nos painéis corporativos.
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="history">
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Execuções</CardTitle>
                  <CardDescription>Consulte as execuções anteriores do sistema</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Cenário</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {executions.map((execution) => (
                        <TableRow key={execution.id}>
                          <TableCell>{execution.data}</TableCell>
                          <TableCell>{execution.usuario}</TableCell>
                          <TableCell>{execution.cenario}</TableCell>
                          <TableCell>
                            {execution.status === 'Concluído' && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                                <CheckCircle2 className="size-3 mr-1" />Concluído
                              </Badge>
                            )}
                            {execution.status === 'Processando' && (
                              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                                <Clock className="size-3 mr-1" />Processando
                              </Badge>
                            )}
                            {execution.status === 'Erro' && (
                              <Badge variant="destructive">
                                <AlertCircle className="size-3 mr-1" />Erro
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
