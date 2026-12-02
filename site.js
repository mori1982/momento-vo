(function () {
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");

  function fecharMenu() {
    nav.classList.remove("aberto");
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = "Menu";
  }

  btn.addEventListener("click", function () {
    var aberto = nav.classList.toggle("aberto");
    btn.setAttribute("aria-expanded", aberto ? "true" : "false");
    btn.textContent = aberto ? "Fechar" : "Menu";
  });

  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") fecharMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") fecharMenu();
  });

  function el(tag, attrs, texto) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (chave) {
        if (chave === "class") node.className = attrs[chave];
        else node.setAttribute(chave, attrs[chave]);
      });
    }
    if (texto != null) node.textContent = texto;
    return node;
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function httpsOk(url) {
    return typeof url === "string" && /^https:\/\/\S+$/i.test(url.trim());
  }

  function dois(n) {
    var s = String(n);
    return s.length < 2 ? "0" + s : s;
  }

  function textoTotal(n) {
    return n + (n === 1 ? " candidato" : " candidatos");
  }

  function aplicarData(texto) {
    ["atualizado-etapas", "atualizado-rodape"].forEach(function (id) {
      var node = document.getElementById(id);
      if (!node) return;
      node.textContent = texto || "";
      var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto || "");
      if (m) node.setAttribute("datetime", m[3] + "-" + m[2] + "-" + m[1]);
    });
  }

  function classificar(status) {
    var s = norm(status);
    if (s.indexOf("andamento") !== -1) {
      return { cls: "andamento", chip: "st-andamento", rotulo: "Em andamento" };
    }
    if (s.indexOf("conclu") !== -1) {
      return { cls: "concluida", chip: "st-concluida", rotulo: "Concluído" };
    }
    return { cls: "proxima", chip: "st-proxima", rotulo: "Previsto" };
  }

  function mostrarErro(id) {
    var node = document.getElementById(id);
    if (node) node.hidden = false;
  }

  function carregar(url) {
    return fetch(url, { cache: "no-cache" }).then(function (resposta) {
      if (!resposta.ok) throw new Error(url);
      return resposta.json();
    });
  }

  function renderCronograma(dados) {
    var etapas = Array.isArray(dados) ? dados : (dados && dados.etapas) || [];
    var atualizado = !Array.isArray(dados) && dados ? dados.atualizado : "";
    aplicarData(atualizado || "");
    var lista = document.getElementById("timeline");
    lista.textContent = "";
    etapas.forEach(function (etapa) {
      if (!etapa || !etapa.etapa) return;
      var info = classificar(etapa.status);
      var li = el("li", { class: info.cls });
      if (info.cls === "andamento") li.setAttribute("aria-current", "step");
      li.appendChild(el("span", { class: "marco", "aria-hidden": "true" }));
      var topo = el("div", { class: "etapa-topo" });
      topo.appendChild(el("h3", null, etapa.etapa));
      li.appendChild(topo);
      li.appendChild(el("p", { class: "etapa-data" }, etapa.data || ""));
      li.appendChild(el("span", { class: "chip " + info.chip }, info.rotulo));
      if (etapa.obs) li.appendChild(el("p", { class: "etapa-obs" }, etapa.obs));
      lista.appendChild(li);
    });
  }

  function rotuloSite(url) {
    return url.replace(/^https:\/\//i, "").replace(/\/$/, "");
  }

  function rotuloRede(rede) {
    var tipo = String(rede.tipo || "").toLowerCase();
    var url = rede.url || "";
    if (tipo === "instagram") return "Instagram";
    if (tipo === "linkedin" && /\/company\//i.test(url)) return "LinkedIn empresa";
    if (tipo === "linkedin") return "LinkedIn";
    return "";
  }

  function infoStatus(status) {
    if (status === "vai_participar") {
      return { ordem: 0, cls: "acomp-participar", chip: "st-participar", rotulo: "Vai participar" };
    }
    if (status === "declinou") {
      return { ordem: 2, cls: "acomp-declinou", chip: "st-declinou", rotulo: "Declinou" };
    }
    return { ordem: 1, cls: "acomp-aguardando", chip: "st-aguardando", rotulo: "Aguardando retorno" };
  }

  function rotuloCard(chave, n) {
    if (chave === "vai_participar") return n === 1 ? "vai participar" : "vão participar";
    if (chave === "declinou") return n === 1 ? "declinou" : "declinaram";
    return "aguardando retorno";
  }

  function aplicarDataCandidatos(texto, iso) {
    var node = document.getElementById("atualizado-candidatos");
    if (!node) return;
    node.textContent = texto || "";
    if (iso) node.setAttribute("datetime", iso);
  }

  function celulaContato(info) {
    var wrap = el("span", { class: "cand-contato", "data-label": "Contatada" });
    if (!info || !info.contatada) {
      wrap.appendChild(el("span", { class: "acomp-nao" }, "Não"));
      return wrap;
    }
    var fluxo = el("span", { class: "acomp-contato" });
    fluxo.appendChild(el("span", { class: "acomp-sim" }, "Sim"));
    if (info.data_contato) {
      fluxo.appendChild(document.createTextNode(", "));
      fluxo.appendChild(el("span", { class: "acomp-data" }, info.data_contato));
    }
    wrap.appendChild(fluxo);
    return wrap;
  }

  function renderResumo(totais) {
    var ul = document.getElementById("acomp-resumo");
    if (!ul || !totais) return;
    ul.textContent = "";
    var itens = [
      ["acomp-card-total", totais.total, "empresas convidadas"],
      ["acomp-card-participar", totais.vai_participar, rotuloCard("vai_participar", totais.vai_participar)],
      ["acomp-card-aguardando", totais.aguardando_retorno, rotuloCard("aguardando_retorno", totais.aguardando_retorno)],
      ["acomp-card-declinou", totais.declinou, rotuloCard("declinou", totais.declinou)]
    ];
    itens.forEach(function (item) {
      var li = el("li", { class: "acomp-card " + item[0] });
      li.appendChild(el("b", null, String(item[1] == null ? "0" : item[1])));
      li.appendChild(el("span", null, item[2]));
      ul.appendChild(li);
    });
    ul.hidden = false;
  }

  function mapaAcompanhamento(acomp) {
    var mapa = {};
    var empresas = acomp && Array.isArray(acomp.empresas) ? acomp.empresas : [];
    empresas.forEach(function (e) {
      if (!e || !e.empresa) return;
      mapa[norm(e.empresa)] = e;
    });
    return mapa;
  }

  function renderCandidatos(listaDados, acomp) {
    var dados = Array.isArray(listaDados) ? listaDados.slice() : [];
    var mapa = mapaAcompanhamento(acomp);
    var ul = document.getElementById("lista");
    var contagem = document.getElementById("contagem");
    var vazio = document.getElementById("vazio");
    var campo = document.getElementById("q");
    var totalNode = document.getElementById("n-candidatos");
    ul.textContent = "";
    var itens = [];

    dados.sort(function (a, b) {
      var ia = infoStatus((mapa[norm(a && a.nome)] || {}).status);
      var ib = infoStatus((mapa[norm(b && b.nome)] || {}).status);
      if (ia.ordem !== ib.ordem) return ia.ordem - ib.ordem;
      var na = norm(a && a.nome);
      var nb = norm(b && b.nome);
      if (na < nb) return -1;
      if (na > nb) return 1;
      return 0;
    });

    dados.forEach(function (c, i) {
      if (!c || !c.nome) return;
      var info = mapa[norm(c.nome)] || null;
      var st = infoStatus(info && info.status);
      var li = el("li", { class: "cand " + st.cls });
      var numero = c.n != null ? c.n : i + 1;
      li.appendChild(el("span", { class: "n" }, dois(numero)));
      li.appendChild(el("span", { class: "emp" }, c.nome));
      var links = el("span", { class: "links" });
      var tem = false;
      if (httpsOk(c.site)) {
        tem = true;
        var site = el("a", {
          class: "site",
          href: c.site.trim(),
          target: "_blank",
          rel: "noopener noreferrer"
        }, rotuloSite(c.site.trim()));
        links.appendChild(site);
      }
      (c.redes || []).forEach(function (rede) {
        if (!rede || !httpsOk(rede.url)) return;
        var rotulo = rotuloRede(rede);
        if (!rotulo) return;
        tem = true;
        var a = el("a", {
          class: "rede",
          href: rede.url.trim(),
          target: "_blank",
          rel: "noopener noreferrer"
        }, rotulo);
        a.setAttribute("aria-label", rotulo + " de " + c.nome);
        links.appendChild(a);
      });
      if (!tem) li.classList.add("so-nome");
      li.appendChild(links);
      li.appendChild(celulaContato(info));
      var statusCell = el("span", { class: "cand-status", "data-label": "Status" });
      statusCell.appendChild(el("span", { class: "chip " + st.chip }, st.rotulo));
      li.appendChild(statusCell);
      var quest = el("span", { class: "cand-quest", "data-label": "Questionário recebido" });
      var enviado = info && info.questionario_enviado;
      quest.appendChild(el("span", { class: enviado ? "acomp-sim" : "acomp-nao" }, enviado ? "Sim" : "Não"));
      li.appendChild(quest);
      li.dataset.busca = norm(c.nome);
      ul.appendChild(li);
      itens.push(li);
    });

    var total = itens.length;
    if (totalNode) totalNode.textContent = String(total);
    if (acomp) {
      aplicarDataCandidatos(acomp.atualizado || "", acomp.atualizado_iso || "");
      renderResumo(acomp.totais);
    }

    function filtrar() {
      var termo = norm(campo.value);
      var visiveis = 0;
      itens.forEach(function (li) {
        var ok = !termo || li.dataset.busca.indexOf(termo) !== -1;
        li.hidden = !ok;
        if (ok) {
          visiveis += 1;
          li.classList.toggle("par", visiveis % 2 === 0);
        }
      });
      vazio.hidden = visiveis !== 0;
      contagem.textContent = termo
        ? "Mostrando " + visiveis + " de " + textoTotal(total)
        : textoTotal(total);
    }

    campo.addEventListener("input", filtrar);
    filtrar();
  }

  function urlDocOk(url) {
    if (httpsOk(url)) return true;
    if (typeof url !== "string") return false;
    return /^(docs|data)\/[A-Za-z0-9._-]+$/.test(url.trim());
  }

  function aplicarLinkForm(id, url) {
    var btn = document.getElementById(id);
    if (!btn || !httpsOk(url)) return;
    btn.setAttribute("href", url.trim());
  }

  function renderListaConduz(lista) {
    var ul = document.getElementById("lista-conduz");
    if (!ul) return;
    ul.textContent = "";
    lista.forEach(function (v) {
      if (!v || !v.nome) return;
      var li = el("li");
      li.appendChild(document.createTextNode(v.papel ? v.nome + ", " + v.papel : v.nome));
      ul.appendChild(li);
    });
  }

  function renderVoluntarios(dados) {
    var lista = Array.isArray(dados) ? dados : (dados && dados.voluntarios) || [];
    renderListaConduz(lista);
    var ul = document.getElementById("vol-lista");
    if (!ul) return;
    ul.textContent = "";
    lista.forEach(function (v) {
      if (!v || !v.nome) return;
      var li = el("li", { class: "vol" });
      var topo = el("div", { class: "vol-topo" });
      topo.appendChild(el("span", { class: "vol-nome" }, v.nome));
      if (v.papel) topo.appendChild(el("span", { class: "vol-papel" }, v.papel));
      li.appendChild(topo);
      ul.appendChild(li);
    });
  }

  function renderConfig(config) {
    config = config || {};
    aplicarLinkForm("btn-sugestoes", config.formSugestoesUrl);
    aplicarLinkForm("btn-indicacao", config.formIndicacaoUrl);

    var docs = Array.isArray(config.documentos) ? config.documentos : [];
    var caixa = document.getElementById("docs");
    var aviso = document.getElementById("docs-vazio");
    caixa.textContent = "";
    var publicados = docs.filter(function (doc) {
      return doc && doc.titulo && urlDocOk(doc.url);
    });
    aviso.hidden = publicados.length > 0;
    publicados.forEach(function (doc) {
      var link = el("a", {
        class: "doc",
        href: doc.url.trim(),
        target: "_blank",
        rel: "noopener noreferrer"
      });
      var ext = /\.pdf(\?|$)/i.test(doc.url) ? "PDF" : "ARQ";
      link.appendChild(el("span", { class: "doc-ico", "aria-hidden": "true" }, ext));
      var bloco = el("div");
      bloco.appendChild(el("h3", null, doc.titulo));
      bloco.appendChild(el("span", { class: "doc-acao" }, ext === "PDF" ? "Abrir PDF" : "Abrir documento"));
      link.appendChild(bloco);
      caixa.appendChild(link);
    });

  }

  carregar("data/cronograma.json").then(renderCronograma).catch(function () {
    mostrarErro("erro-etapas");
  });

  Promise.all([
    carregar("data/candidatos.json"),
    carregar("data/acompanhamento.json").catch(function () { return null; })
  ]).then(function (pares) {
    renderCandidatos(pares[0], pares[1]);
  }).catch(function () {
    mostrarErro("erro-candidatos");
    var contagem = document.getElementById("contagem");
    if (contagem) contagem.textContent = "";
  });

  carregar("data/config.json").then(renderConfig).catch(function () {});

  carregar("data/voluntarios.json").then(renderVoluntarios).catch(function () {
    mostrarErro("erro-voluntarios");
  });
})();
