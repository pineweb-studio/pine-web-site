"""Gera as artes dos posts 10 a 12 reaproveitando o estilo de gerar.py.
Uso: python3 gerar_10-12.py <caminho-do-repo>"""
import pathlib, sys

src = (pathlib.Path(__file__).parent / "gerar.py").read_text()
exec(src.split("posts = {}")[0])  # CSS, render() e shot() de gerar.py
TMP.mkdir(parents=True, exist_ok=True)

# 10 — Seu site está pronto pro Google e pra IA?
teste = [("Você tem site próprio?", "Não só Instagram: um site com domínio no seu nome."),
         ("O texto diz o que você faz e onde?", "Serviço e cidade escritos no site, não só dentro de fotos."),
         ("Seu perfil no Google Maps está certo?", "Endereço, horário e contato configurados."),
         ("Abre rápido no celular e tem HTTPS?", "Site lento ou “não seguro” faz o cliente desistir.")]
cards = "".join(f'<div class="card" style="padding:30px 36px;font-size:36px"><div class="num">{i}</div><div><b>{t}</b><br>{d}</div></div>' for i, (t, d) in enumerate(teste, 1))
s10 = [render("10-1", "dark", '<div class="center"><div class="eyebrow">Teste rápido</div><h1>Seu site está pronto pro <span class="hl">Google e pra IA?</span></h1><p>Seu cliente pesquisa no Google e já pergunta pra IA também. Faça o teste.</p></div>', "1/3", True),
       render("10-2", "light", f'<div class="eyebrow">Responda sim ou não</div><div class="row" style="margin-top:0;gap:24px">{cards}</div>', "2/3"),
       render("10-3", "amber", '<div class="center"><h1>Faltou algum “sim”?</h1><p style="color:#163A2C">A PineWeb cria seu site preparado para buscas, com o Google Maps configurado: pronto pra ser encontrado no Google e na IA.</p><div><span class="cta">Link na bio →</span></div></div>', "3/3")]

# 11 — 5 erros que escondem seu negócio no Google
erros = [("Só ter Instagram", "Tenha um site próprio, com domínio no seu nome."),
         ("Google Maps sem configurar", "Endereço, horário e telefone certos, pra quem procura achar você."),
         ("Informação só dentro de imagens", "Escreva no site, em texto, o que você faz e em qual cidade."),
         ("Site lento no celular", "Um site leve, pensado pro celular. É por ele que a maioria dos clientes abre."),
         ("Site sem HTTPS", "Site seguro, com o cadeado do HTTPS e sem aviso de “não seguro” no navegador.")]
s11 = [render("11-1", "dark", '<div class="center"><div class="eyebrow">Cuidado</div><h1>5 erros que <span class="hl">escondem</span> seu negócio no Google</h1><p>Arraste e veja se algum é o seu.</p></div>', "1/7", True)]
for i, (t, d) in enumerate(erros, start=2):
    s11.append(render(f"11-{i}", "light", f'<div class="center"><span class="tag" style="margin:0 0 40px;align-self:flex-start">Erro {i-1}</span><h2>{t}</h2><p><b style="color:#2E7D5B">Como resolver:</b> {d}</p></div>', f"{i}/7"))
s11.append(render("11-7", "amber", '<div class="center"><h1>Na PineWeb, seu site já sai com isso resolvido.</h1><p style="color:#163A2C">Preparado para buscas, pensado pro celular, com HTTPS e Google Maps configurado.</p><div><span class="cta">Link na bio →</span></div></div>', "7/7"))

# 12 — Metas 2027 pro seu negócio online
metas = [("Ter um site com domínio no seu nome", ""),
         ("Configurar o perfil no Google Maps", ""),
         ("Colocar fotos reais do negócio", ""),
         ("Deixar o WhatsApp a um clique", ""),
         ("Estar pronto pra ser encontrado no Google e na IA", "")]
cards = "".join(f'<div class="card" style="padding:30px 36px;font-size:38px;align-items:center"><div class="num">{i}</div><div><b>{t}</b></div></div>' for i, (t, _) in enumerate(metas, 1))
s12 = [render("12-1", "dark", '<div class="center"><div class="eyebrow">2027</div><h1>Metas 2027 pro seu negócio <span class="hl">online</span></h1><p>Salve e comece o ano com a lista pronta.</p></div>', "1/3", True),
       render("12-2", "light", f'<div class="eyebrow">Salve pra riscar</div><div class="row" style="margin-top:0;gap:24px">{cards}</div>', "2/3"),
       render("12-3", "amber", '<div class="center"><h1>Bora riscar a meta número 1 logo em janeiro?</h1><p style="color:#163A2C">Site simples fica pronto em 7 dias, depois que chegam fotos e textos. Sem mensalidade.</p><div><span class="cta">Link na bio →</span></div></div>', "3/3")]

print(s10 + s11 + s12)
