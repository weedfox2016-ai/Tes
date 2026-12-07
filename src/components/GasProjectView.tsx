import React, { useState } from 'react';
import { Copy, Download, Check, Code2, BookOpen } from 'lucide-react';
import setupGsRaw from '../gas/Setup.gs?raw';
import codeGsRaw from '../gas/Code.gs?raw';
import indexHtmlRaw from '../gas/Index.html?raw';

interface GasProjectViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type FileTab = 'Setup.gs' | 'Code.gs' | 'Index.html' | 'Guia';

const FILES: Record<'Setup.gs' | 'Code.gs' | 'Index.html', { content: string; desc: string }> = {
  'Setup.gs': {
    content: setupGsRaw,
    desc: 'Cria e formata automaticamente as 8 abas no Google Sheets (PRODUTOS, INVENTARIOS, CONTAGENS, MOVIMENTACOES, USUARIOS, HISTORICO, INSPECOES e INSPECOES_ITENS).'
  },
  'Code.gs': {
    content: codeGsRaw,
    desc: 'Backend completo via google.script.run com LockService contra alterações simultâneas, SHA-256 com salt, inventários, inspeções mensais e relatórios.'
  },
  'Index.html': {
    content: indexHtmlRaw,
    desc: 'Frontend completo responsivo (HTML5, CSS3 e JS) integrado exclusivamente via google.script.run, sem fetch() ou problemas de CORS.'
  }
};

export const GasProjectView: React.FC<GasProjectViewProps> = ({ onNotify }) => {
  const [tab, setTab] = useState<FileTab>('Setup.gs');
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = async (name: 'Setup.gs' | 'Code.gs' | 'Index.html') => {
    try {
      await navigator.clipboard.writeText(FILES[name].content);
      setCopied(name);
      onNotify(`${name} copiado para a área de transferência.`, 'success');
      setTimeout(() => setCopied(null), 2000);
    } catch {
      onNotify('Não foi possível copiar automaticamente. Selecione o código abaixo.', 'error');
    }
  };

  const handleDownload = (name: 'Setup.gs' | 'Code.gs' | 'Index.html') => {
    const blob = new Blob([FILES[name].content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Código-Fonte Completo para Google Apps Script
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Arquivos completos prontos para copiar e colar no editor do Google Apps Script vinculado ao Google Sheets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-md">
            {(['Setup.gs', 'Code.gs', 'Index.html', 'Guia'] as FileTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  tab === t ? 'bg-white text-[#0033A0] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'Guia' ? <BookOpen className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
                {t === 'Guia' ? 'Passo a Passo de Implantação' : t}
              </button>
            ))}
          </div>
        </div>

        {tab === 'Guia' ? (
          <div className="pt-5 space-y-5 text-sm text-slate-700 leading-relaxed">
            <div>
              <h3 className="font-display font-bold text-slate-900 mb-1">
                1. Criar a Planilha Google
              </h3>
              <p>
                Acesse <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">sheets.new</span> no navegador com sua conta Google corporativa e renomeie a planilha para <strong>Saint-Gobain | Gestão de Inventário e Estoque</strong>.
              </p>
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 mb-1">
                2. Abrir o Google Apps Script e criar os 3 arquivos
              </h3>
              <p>
                No menu superior da planilha, clique em <strong>Extensões → Apps Script</strong>. No editor que abrir:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-slate-600">
                <li>Renomeie o arquivo padrão <span className="font-mono text-xs">Código.gs</span> para <strong>Code.gs</strong> e cole o conteúdo completo da aba <strong>Code.gs</strong>.</li>
                <li>Clique em <strong>+ → Script</strong>, nomeie como <strong>Setup</strong> (o editor criará <span className="font-mono text-xs">Setup.gs</span>) e cole o conteúdo completo da aba <strong>Setup.gs</strong>.</li>
                <li>Clique em <strong>+ → HTML</strong>, nomeie exatamente como <strong>Index</strong> (o editor criará <span className="font-mono text-xs">Index.html</span>) e cole o conteúdo completo da aba <strong>Index.html</strong>.</li>
                <li>Salve todos os arquivos (<span className="font-mono text-xs">Ctrl + S</span>).</li>
              </ul>
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 mb-1">
                3. Executar a função de inicialização
              </h3>
              <p>
                Selecione o arquivo <strong>Setup.gs</strong>, escolha a função <strong>inicializarSistema</strong> na barra superior e clique em <strong>Executar</strong>. Autorize as permissões solicitadas pelo Google. Todas as 8 abas (PRODUTOS, INVENTARIOS, CONTAGENS, MOVIMENTACOES, USUARIOS, HISTORICO, INSPECOES e INSPECOES_ITENS) serão criadas, formatadas no azul Saint-Gobain e populadas com o usuário inicial (<span className="font-mono text-xs">admin</span> / <span className="font-mono text-xs">SaintGobain@2026</span>).
              </p>
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 mb-1">
                4. Publicar como Aplicativo da Web
              </h3>
              <p>
                Clique em <strong>Implantar → Nova implantação</strong>, selecione o tipo <strong>App da Web</strong>, defina <em>Executar como:</em> <strong>Eu (proprietário)</strong> e <em>Quem pode acessar:</em> <strong>Qualquer pessoa com conta Google</strong> (ou dentro da organização). Clique em <strong>Implantar</strong> e abra a URL gerada.
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">{FILES[tab].desc}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(tab)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar {tab}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(tab)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copied === tab ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied === tab ? 'Copiado!' : `Copiar ${tab}`}
                </button>
              </div>
            </div>

            <pre className="w-full max-h-[540px] overflow-auto bg-slate-950 text-slate-100 p-4 rounded-md text-xs font-mono leading-relaxed border border-slate-800">
              <code>{FILES[tab].content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
