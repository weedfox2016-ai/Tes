import React, { useState, useRef, useEffect } from 'react';
import { Camera, CameraOff, Search, Package, CheckCircle2, Lock } from 'lucide-react';
import { Produto } from '../types';

interface ScannerViewProps {
  produtos: Produto[];
  onBuscarPorCodigo: (codigo: string) => Produto | null;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ScannerView: React.FC<ScannerViewProps> = ({
  produtos,
  onBuscarPorCodigo,
  onNotify
}) => {
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState<Produto | null | undefined>(undefined);
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const pararCamera = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraAtiva(false);
  };

  useEffect(() => {
    return () => pararCamera();
  }, []);

  const localizar = (termo: string) => {
    const clean = termo.trim();
    if (!clean) return;
    setCodigo(clean);
    const encontrado = onBuscarPorCodigo(clean);
    setResultado(encontrado);
    if (!encontrado) {
      onNotify(`Nenhum material encontrado para "${clean}".`, 'error');
    }
  };

  const iniciarCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      setCameraAtiva(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if ('BarcodeDetector' in window) {
        const DetectorClass = (window as unknown as {
          BarcodeDetector: new (opts: { formats: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
          };
        }).BarcodeDetector;
        const detector = new DetectorClass({
          formats: ['qr_code', 'ean_13', 'ean_8', 'code_128']
        });

        timerRef.current = window.setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              const raw = codes[0].rawValue;
              pararCamera();
              localizar(raw);
              onNotify(`Código detectado: ${raw}`, 'success');
            }
          } catch {
            // Ignora frame sem código
          }
        }, 450);
      } else {
        onNotify('Câmera ativa. Utilize o campo manual ou leitor USB caso o navegador não suporte BarcodeDetector.', 'success');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? `Erro ao abrir câmera: ${err.message}` : 'Permissão de câmera negada.',
        'error'
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    localizar(codigo);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900">
              Leitor de QR Code e Código de Barras EAN
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aponte a câmera do dispositivo ou utilize um coletor USB / digitação manual.
            </p>
          </div>
          {cameraAtiva ? (
            <button
              type="button"
              onClick={pararCamera}
              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <CameraOff className="w-3.5 h-3.5" />
              Desligar Câmera
            </button>
          ) : (
            <button
              type="button"
              onClick={iniciarCamera}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              Ativar Câmera
            </button>
          )}
        </div>

        <div className="w-full aspect-4/3 bg-slate-900 rounded-md overflow-hidden flex items-center justify-center relative border border-slate-200">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraAtiva ? 'block' : 'hidden'}`}
          />
          {!cameraAtiva && (
            <div className="text-center px-6 text-slate-400">
              <Camera className="w-10 h-10 mx-auto mb-2 opacity-60" />
              <div className="text-xs">Clique em Ativar Câmera para escanear QR Code ou EAN</div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Bipar ou digitar EAN, QR Code ou Código Interno..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md whitespace-nowrap shrink-0"
          >
            Localizar
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-500 mb-2">
            Atalhos de leitura rápida (catálogo cadastrado):
          </div>
          <div className="flex flex-wrap gap-2">
            {produtos.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => localizar(p.codigoEan || p.codigoInterno)}
                className="px-2.5 py-1 text-xs font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors whitespace-nowrap shrink-0"
              >
                {p.codigoEan || p.codigoInterno}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="font-display font-semibold text-base text-slate-900 pb-4 mb-5 border-b border-slate-200">
          Ficha do Material Localizado
        </h2>

        {resultado === undefined && (
          <div className="py-16 text-center text-sm text-slate-500">
            Realize a leitura de um código de barras EAN ou QR Code para exibir a localização e o saldo em estoque.
          </div>
        )}

        {resultado === null && (
          <div className="py-12 text-center">
            <div className="text-sm font-semibold text-red-600">
              Material não encontrado para o código &ldquo;{codigo}&rdquo;.
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Verifique se o código interno, EAN ou QR Code está cadastrado na base.
            </p>
          </div>
        )}

        {resultado && (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              {resultado.foto ? (
                <img
                  src={resultado.foto}
                  alt={resultado.descricao}
                  referrerPolicy="no-referrer"
                  className="w-28 h-24 rounded-md object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-28 h-24 rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                  <Package className="w-8 h-8" />
                </div>
              )}
              <div>
                <div className="font-mono text-xs font-semibold text-[#0033A0]">
                  {resultado.codigoInterno} · {resultado.categoria}
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-1">
                  {resultado.descricao}
                </h3>
                <div className="mt-2">
                  {resultado.status === 'Disponível' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Material Disponível
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                      <Lock className="w-4 h-4" />
                      Material Bloqueado
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
              <div>
                <div className="text-xs text-slate-500">Setor Responsável</div>
                <div className="font-semibold text-slate-900 mt-0.5">{resultado.setor}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Localização Física</div>
                <div className="font-semibold text-slate-900 mt-0.5">{resultado.localizacao || '-'}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Saldo Atual</div>
                <div className="font-mono tabular-nums font-bold text-xl text-slate-900 mt-0.5">
                  {resultado.quantidade} {resultado.unidade}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Códigos de Rastreio</div>
                <div className="font-mono text-xs text-slate-700 mt-1">
                  EAN: {resultado.codigoEan || '-'}
                  <br />
                  QR: {resultado.qrCode}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
