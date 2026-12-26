// ================================================================ ScriptUI panel
var JZ_SECTION = 'JIZURA';
function jzGet(key, def) { try { if (app.settings.haveSetting(JZ_SECTION, key)) return decodeURIComponent(app.settings.getSetting(JZ_SECTION, key)); } catch (e) {} return def; }
function jzPut(key, v) { try { app.settings.saveSetting(JZ_SECTION, key, encodeURIComponent(String(v))); } catch (e) {} }

var JZ_SAMPLE = '晚風把影子/拉成一條線\n口袋裡還藏著沒寄出的信\n喂，現在追上去還來得及嗎\n*微光*也要燒到最後!';

function jzUI(thisObj) {
    var win = (thisObj instanceof Panel) ? thisObj : new Window('palette', 'JIZURA', undefined, { resizeable: true });
    win.orientation = 'column'; win.alignChildren = ['fill', 'top']; win.spacing = 6; win.margins = 10;
    var head = win.add('group'); head.alignChildren = ['left', 'center'];
    var ttl = head.add('statictext', undefined, 'JIZURA 字面  lyric motion  v' + JZ_PANEL_VERSION + '（' + jzPartsCount() + ' 零件）'); try { ttl.graphics.font = ScriptUI.newFont(ttl.graphics.font.name, 'BOLD', 14); } catch (e) {}

    var tp = win.add('tabbedpanel'); tp.alignChildren = ['fill', 'top'];
    // ---------------- tab 1: from lyrics
    var t1 = tp.add('tab', undefined, '從歌詞'); t1.orientation = 'column'; t1.alignChildren = ['fill', 'top']; t1.spacing = 6; t1.margins = 8;
    t1.add('statictext', undefined, '歌詞（1 行＝1 句　/ 分段　*強調*　行尾! 衝擊）');
    var lyr = t1.add('edittext', undefined, jzGet('lyrics', JZ_SAMPLE), { multiline: true, wantReturn: true, scrolling: true }); lyr.preferredSize = [340, 150];
    var gT = t1.add('group'); gT.add('statictext', undefined, '歌名'); var eTitle = gT.add('edittext', undefined, jzGet('title', '')); eTitle.preferredSize.width = 120;
    gT.add('statictext', undefined, '演唱者'); var eArtist = gT.add('edittext', undefined, jzGet('artist', '')); eArtist.preferredSize.width = 100;
    var bOmk = t1.add('button', undefined, '隨機生成一版（每按一次都不同）');
    bOmk.helpTip = '隨機決定風格、氛圍、效果強度、配色與種子，並建立新的合成';
    try { bOmk.preferredSize.height = 34; bOmk.graphics.font = ScriptUI.newFont(bOmk.graphics.font.name, 'BOLD', 13); } catch (e) {}
    var gSw = t1.add('group'); gSw.orientation = 'column'; gSw.alignChildren = ['left', 'top']; gSw.spacing = 2;
    var cExtra = gSw.add('checkbox', undefined, '也使用追加的零件'); cExtra.value = jzGet('extra', '0') === '1';
    cExtra.helpTip = '取消勾選時只用最初版本的零件（356 種、12 種風格）。勾選後，之後追加的零件、風格與字型也會列入候選';
    var cWa = gSw.add('checkbox', undefined, '也使用和風零件'); cWa.value = jzGet('wa', '1') === '1';
    cWa.helpTip = '燈籠、明信片、紙門、扇子、家紋、青海波、櫻花瓣等和風圖形與和風風格。取消勾選後不會自動選用（在追加組的判斷之後套用）';
    var cTypo = gSw.add('checkbox', undefined, '使用文字 PV 零件'); cTypo.value = jzGet('typo', '1') === '1';
    cTypo.helpTip = '只用線條、數字與排字呈現的零件（約 50 種）';
    var cKin = gSw.add('checkbox', undefined, '使用動態文字零件'); cKin.value = jzGet('kinetic', '1') === '1';
    cKin.helpTip = '逐詞移動、彈跳、堆疊，以動態為主的零件（約 50 種）';
    var cHor = gSw.add('checkbox', undefined, '也使用恐怖零件'); cHor.value = jzGet('horror', '0') === '1';
    cHor.helpTip = '氣氛陰森的零件（約 50 種）與 3 套配色。勾選後，隨機生成的氛圍會加入「恐怖」（恐怖零件只在氛圍為「恐怖」時使用）';
    var cX2 = gSw.add('checkbox', undefined, '也使用追加組 2 的零件'); cX2.value = jzGet('extra2', '0') === '1';
    cX2.helpTip = 'v0.12 追加的零件。文字 PV、動態文字、恐怖、和風的新零件，要各自的選項也勾選才會使用';
    var gLang = gSw.add('group'); gLang.spacing = 4; gLang.add('statictext', undefined, '歌詞語言');
    var JZ_LANG_KEYS = ['auto', 'ja', 'zh-Hant', 'zh-Hans', 'ko', 'en'];
    var ddLang = gLang.add('dropdownlist', undefined, ['自動判斷', '日文', '繁體中文', '简体中文', '한국어', 'English']); ddLang.selection = parseInt(jzGet('lang', '0'), 10) || 0;
    ddLang.helpTip = '中文（繁體、簡體）與韓文歌詞會使用含有該文字的字型（選擇與各風格相近的字型）。自動判斷會依假名、韓文字母，以及繁體或簡體特有的字來決定';
    function switches() { return { extra: cExtra.value, wa: cWa.value, typo: cTypo.value, kinetic: cKin.value, horror: cHor.value, extra2: cX2.value, lang: JZ_LANG_KEYS[ddLang.selection ? ddLang.selection.index : 0] }; }
    var gS = t1.add('group'); gS.add('statictext', undefined, '風格');
    var styleNames = [], i;
    for (i = 0; i < JZ_DATA.styleOrder.length; i++) { var stI = JZ_DATA.styles[JZ_DATA.styleOrder[i]]; styleNames.push(stI.name + (stI.extra || stI.wa ? '  〔' + (stI.extra ? '追加' : '') + (stI.extra && stI.wa ? '・' : '') + (stI.wa ? '和' : '') + '〕' : '') + (stI.set === 'horror' ? '  〔恐〕' : '')); }
    var ddStyle = gS.add('dropdownlist', undefined, styleNames); ddStyle.selection = parseInt(jzGet('style', '0'), 10) || 0;
    var gC = t1.add('group'); gC.add('statictext', undefined, '尺寸');
    var sizes = ['與目前的合成相同', '1920×1080', '1080×1920', '1080×1080', '3840×2160', '1280×720', '1440×1080 (4:3)', '1080×1440 (3:4)'];
    var ddSize = gC.add('dropdownlist', undefined, sizes); ddSize.selection = parseInt(jzGet('size', '1'), 10) || 0;
    gC.add('statictext', undefined, 'fps'); var ddFps = gC.add('dropdownlist', undefined, ['24', '30', '60']); ddFps.selection = parseInt(jzGet('fps', '0'), 10) || 0;
    var gK = t1.add('group'); gK.add('statictext', undefined, '背景');
    var ddKey = gK.add('dropdownlist', undefined, ['一般（風格的背景）', '綠幕（合成用）', '黑幕（合成用）']); ddKey.selection = parseInt(jzGet('key', '0'), 10) || 0;
    ddKey.helpTip = '綠幕／黑幕：只把白色文字與效果做在單色背景上（沒有背景花紋、紙張、顆粒與暗角）。綠幕用去背，黑幕用濾色混合';
    var cCenter = t1.add('checkbox', undefined, '中央留空（放人物用：橫式排左右，直式排上下）'); cCenter.value = jzGet('center', '0') === '1';
    cCenter.helpTip = '假設中央會疊上人物，把文字與效果依片段排在兩側（橫式為左右，直式為上下，逐行交替）。背景與畫面效果仍是整個畫面';
    var gCD = t1.add('group'); gCD.add('statictext', undefined, '　直式畫面時'); var ddCDir = gCD.add('dropdownlist', undefined, ['上下分開', '左右分開']); ddCDir.selection = parseInt(jzGet('centerDir', '0'), 10) || 0;
    var cLight = t1.add('checkbox', undefined, '輕量（讓 AE 播放更順）'); cLight.value = jzGet('light', '0') === '1';
    cLight.helpTip = '省略色彩偏移的複本、紙張質感、光暈、顆粒與部分畫面效果，讓 After Effects 播放更順（建議長歌使用）';

    var pT = t1.add('panel', undefined, '時間'); pT.alignChildren = ['left', 'top']; pT.margins = 10;
    var rAuto = pT.add('radiobutton', undefined, '自動（依字數與 BPM）／LRC 時間');
    var rLayer = pT.add('radiobutton', undefined, '用所選圖層的標記當作每行開頭');
    var rComp = pT.add('radiobutton', undefined, '用合成標記當作每行開頭');
    var tm = jzGet('timing', 'auto'); rAuto.value = tm === 'auto'; rLayer.value = tm === 'layer'; rComp.value = tm === 'comp';
    var gB = pT.add('group'); gB.add('statictext', undefined, 'BPM'); var eBpm = gB.add('edittext', undefined, jzGet('bpm', '')); eBpm.preferredSize.width = 50;
    gB.add('statictext', undefined, '每行長度'); var eScale = gB.add('edittext', undefined, jzGet('lineScale', '1')); eScale.preferredSize.width = 40;
    var cAudio = pT.add('checkbox', undefined, '把所選音訊圖層放進新合成'); cAudio.value = jzGet('audio', '1') === '1';

    var pF = t1.add('panel', undefined, '效果'); pF.alignChildren = ['fill', 'top']; pF.margins = 10;
    var gM = pF.add('group'); gM.add('statictext', undefined, '氛圍').preferredSize.width = 86;
    var moodNames = ['標準（使用所有手法）'];
    for (i = 0; i < JZ_DATA.moodOrder.length; i++) moodNames.push(JZ_DATA.moods[JZ_DATA.moodOrder[i]].name);
    var ddMood = gM.add('dropdownlist', undefined, moodNames); ddMood.selection = parseInt(jzGet('mood', '0'), 10) || 0;
    ddMood.helpTip = '依氛圍縮小使用的版面、進場與退場手法（可用種子重現）';
    function slider(parent, label, key, def) {
        var g = parent.add('group'); g.add('statictext', undefined, label).preferredSize.width = 86;
        var v = parseFloat(jzGet(key, String(def)));
        var s = g.add('slider', undefined, v, 0, 100); s.preferredSize.width = 170;
        var t = g.add('statictext', undefined, String(Math.round(v))); t.preferredSize.width = 30;
        s.onChanging = function () { t.text = String(Math.round(s.value)); };
        s.key = key; s.lbl = t; return s;
    }
    var sMotion = slider(pF, '動態強度', 'motion', 70), sGlitch = slider(pF, '故障', 'glitch', 55), sChroma = slider(pF, '色彩偏移', 'chroma', 70);
    var sDecor = slider(pF, '裝飾量', 'decor', 50), sDensity = slider(pF, '片段細度', 'density', 55), sTexture = slider(pF, '質感', 'texture', 60), sBg = slider(pF, '背景切換', 'bgSwitch', 35);
    var gO = pF.add('group');
    var cTwos = gO.add('checkbox', undefined, '一拍二'); cTwos.value = jzGet('twos', '1') === '1';
    var cFlash = gO.add('checkbox', undefined, '閃光'); cFlash.value = jzGet('flash', '1') === '1';
    gO.add('statictext', undefined, 'HUD'); var ddHud = gO.add('dropdownlist', undefined, ['依風格', '顯示', '不顯示']); ddHud.selection = parseInt(jzGet('hud', '0'), 10) || 0;
    var gSeed = t1.add('group'); gSeed.add('statictext', undefined, '種子');
    var eSeed = gSeed.add('edittext', undefined, jzGet('seed', '20260922')); eSeed.preferredSize.width = 110;
    var bShuffle = gSeed.add('button', undefined, '重新排列');
    bShuffle.onClick = function () { eSeed.text = String(Math.floor(Math.random() * 999999999)); };

    var pP = t1.add('panel', undefined, '強調色與偏移色'); pP.alignChildren = ['fill', 'top']; pP.margins = 10; pP.spacing = 6;
    var gP1 = pP.add('group');
    var cPal = gP1.add('checkbox', undefined, '覆寫風格的顏色'); cPal.value = jzGet('palOn', '0') === '1';
    var bPal = gP1.add('button', undefined, '隨機配色');
    bPal.helpTip = '隨機選擇適合背景的強調色與偏移色 A/B（亮度依背景自動調整）';
    var gP2 = pP.add('group'); gP2.spacing = 10;
    function colorField(label, key) {
        var g = gP2.add('group'); g.orientation = 'column'; g.alignChildren = ['left', 'top']; g.spacing = 2;
        g.add('statictext', undefined, label);
        var row = g.add('group'); row.spacing = 4;
        var sw = row.add('group'); sw.preferredSize = [16, 16];
        var e = row.add('edittext', undefined, jzGet('pal_' + key, '')); e.characters = 8;
        var f = { e: e, sw: sw, key: key };
        e.onChange = function () { var h = jzCleanHex(e.text); if (h) { e.text = h; cPal.value = true; } paint(f); };
        return f;
    }
    function paint(f) {
        var h = jzCleanHex(f.e.text); if (!h) return;
        try { var c = jzHex(h); f.sw.graphics.backgroundColor = f.sw.graphics.newBrush(f.sw.graphics.BrushType.SOLID_COLOR, [c[0], c[1], c[2], 1]); } catch (e) {}
    }
    var fAcc = colorField('強調色', 'accent'), fGA = colorField('偏移色A', 'ghostA'), fGB = colorField('偏移色B', 'ghostB'), palFields = [fAcc, fGA, fGB];
    function curStyle() { return JZ_DATA.styles[JZ_DATA.styleOrder[ddStyle.selection ? ddStyle.selection.index : 0]] || JZ_DATA.styles.noir; }
    function setPal(p) { fAcc.e.text = p.accent; fGA.e.text = p.ghostA; fGB.e.text = p.ghostB; for (var q = 0; q < 3; q++) paint(palFields[q]); }
    function showStylePal() { var sc = curStyle().schemes[0]; setPal({ accent: sc.accent, ghostA: sc.ghostA, ghostB: sc.ghostB }); }
    if (!cPal.value || !jzCleanHex(fAcc.e.text)) showStylePal(); else setPal({ accent: fAcc.e.text, ghostA: fGA.e.text, ghostB: fGB.e.text });
    ddStyle.onChange = function () { if (!cPal.value) showStylePal(); };
    bPal.onClick = function () { setPal(jzRandomPalette(curStyle().schemes[0].bg)); cPal.value = true; status.text = '已變更配色，按「建立合成」後生效'; };
    cPal.onClick = function () { if (!cPal.value) showStylePal(); };

    var gGo = t1.add('group'); gGo.alignChildren = ['fill', 'center'];
    var bBuild = gGo.add('button', undefined, '建立合成'); bBuild.alignment = ['fill', 'center'];

    // ---------------- tab 2: from JSON
    var t2 = tp.add('tab', undefined, '從 JSON'); t2.orientation = 'column'; t2.alignChildren = ['fill', 'top']; t2.margins = 8;
    t2.add('statictext', undefined, '讀取網頁版 JIZURA 以「匯出 AE 資料」產生的 .json，', undefined, { multiline: true });
    t2.add('statictext', undefined, '以相同的時間、版面與效果建立可編輯的合成。', undefined, { multiline: true });
    var cAudio2 = t2.add('checkbox', undefined, '也放入所選的音訊圖層'); cAudio2.value = true;
    var bJson = t2.add('button', undefined, '選擇 JSON 並建立…');
    t2.add('statictext', undefined, '結果不如預期時，請用下方按鈕儲存診斷報告（JIZURA_report.txt）。', undefined, { multiline: true });
    var bDiag = t2.add('button', undefined, '儲存診斷報告（最後建立的合成）');

    // ---------------- tab 3: fonts
    var t3 = tp.add('tab', undefined, '字型'); t3.orientation = 'column'; t3.alignChildren = ['fill', 'top']; t3.margins = 8;
    t3.add('statictext', undefined, '以 PostScript 名稱指定（找不到指定字型時使用這裡的設定）', undefined, { multiline: true });
    function fontRow(label, key, def) { var g = t3.add('group'); g.add('statictext', undefined, label).preferredSize.width = 70; var e = g.add('edittext', undefined, jzGet('font_' + key, def)); e.preferredSize.width = 230; return e; }
    var fDisplay = fontRow('標題', 'display', 'YuGothic-Bold'), fSerif = fontRow('明體', 'serif', 'YuMincho-Demibold'), fBody = fontRow('小字', 'body', 'YuGothic-Medium'), fMono = fontRow('等寬', 'mono', 'Consolas');
    var cForce = t3.add('checkbox', undefined, '一律使用這 4 種字型（不自動選擇）'); cForce.value = jzGet('forceFonts', '0') === '1';
    var bPick = t3.add('button', undefined, '把所選文字圖層的字型設為「標題」');
    bPick.onClick = function () {
        var c = app.project.activeItem;
        if (!(c instanceof CompItem) || !c.selectedLayers.length) { alert('請選擇文字圖層'); return; }
        try { fDisplay.text = c.selectedLayers[0].property('ADBE Text Properties').property('ADBE Text Document').value.font; } catch (e) { alert('這不是文字圖層'); }
    };
    t3.add('statictext', undefined, '如果已安裝 Noto Sans JP、Noto Serif JP、Dela Gothic One 等字型，會自動使用（AE 2024 以後）。', undefined, { multiline: true });

    var status = win.add('statictext', undefined, '準備完成', { truncate: 'end' });
    var gRun = win.add('group'); gRun.alignChildren = ['fill', 'center'];
    var pbar = gRun.add('progressbar', undefined, 0, 100); pbar.alignment = ['fill', 'center']; pbar.preferredSize.height = 6;
    var bStop = gRun.add('button', undefined, '中止'); bStop.enabled = false; bStop.helpTip = '停止製作（以目前完成的片段收尾）';
    tp.selection = t1;

    // ---- build in short steps: After Effects gets control back between steps (app.scheduleTask), so long songs
    //      don't freeze it into "not responding"; the bar shows progress and 中止 finishes with the cuts built so far
    var RUN = null;
    function setRunning(on) { bBuild.enabled = bOmk.enabled = bJson.enabled = !on; bStop.enabled = on; if (!on) pbar.value = 0; }
    function runBuild(plan, bo, undoName, done) {
        if (RUN) { alert('JIZURA：正在製作中。請等待完成，或按「中止」'); return; }
        var job = null;
        app.beginUndoGroup(undoName);
        try { job = jzBuildStart(plan, bo); }
        catch (e) { alert('建立時發生錯誤：' + e.toString() + (e.line ? ' (line ' + e.line + ')' : '')); }
        finally { app.endUndoGroup(); }
        if (!job) { done(null); return; }
        RUN = { job: job, done: done, name: undoName, t0: new Date().getTime() };
        setRunning(true);
        $.global.__JZ_TICK = tick;
        if (!schedule()) { while (RUN) tick(true); }          // no scheduleTask: plain loop (the old behaviour)
    }
    function schedule() { try { app.scheduleTask('if ($.global.__JZ_TICK) $.global.__JZ_TICK();', 20, false); return true; } catch (e) { return false; } }
    function tick(sync) {
        var R = RUN; if (!R) return;
        var err = null, job = R.job;
        app.beginUndoGroup(R.name);
        try { job.step(sync ? 1e9 : 900); }
        catch (e) { err = e.toString() + (e.line ? ' (line ' + e.line + ')' : ''); }
        finally { app.endUndoGroup(); }
        if (err || job.finished) {
            RUN = null; $.global.__JZ_TICK = null; setRunning(false);
            if (err) alert('建立時發生錯誤：' + err);
            R.done(err ? null : job.comp, job);
            return;
        }
        var k = job.phase === 'cuts' ? job.done / Math.max(1, job.total) * 0.9 : 0.9 + 0.1 * job.eventsDone / Math.max(1, job.events);
        pbar.value = Math.round(k * 100);
        status.text = '建立中… ' + Math.round(k * 100) + '%（' + (job.phase === 'cuts' ? job.done + ' / ' + job.total + ' 片段' : '正在加入效果') + '）';
        try { if (win.update) win.update(); } catch (eu) {}
        if (!sync && !schedule()) { while (RUN) tick(true); }
    }
    bStop.onClick = function () { if (RUN) { RUN.job.cancelled = true; status.text = '正在中止…（以已完成的片段收尾）'; } };

    function roles() {
        jzPut('font_display', fDisplay.text); jzPut('font_serif', fSerif.text); jzPut('font_body', fBody.text); jzPut('font_mono', fMono.text); jzPut('forceFonts', cForce.value ? '1' : '0');
        return { display: fDisplay.text, serif: fSerif.text, body: fBody.text, mono: fMono.text, __force: cForce.value };
    }
    function audioSel(on) {
        var c = app.project.activeItem;
        if (!on || !(c instanceof CompItem) || !c.selectedLayers.length) return null;
        var L = c.selectedLayers[0];
        try { if (L.hasAudio && L.source) return { item: L.source, start: L.startTime }; } catch (e) {}
        return null;
    }
    var fontNoted = false, lastComp = null, lastPlan = null;
    function report(comp, t0, label) {
        var s = (label ? label + '  ' : '') + (comp ? comp.name : '') + ' — ' + ((new Date().getTime() - t0) / 1000).toFixed(1) + 's';
        if (JZLOG.length) { s += ' / 注意 ' + JZLOG.length + '件'; alert('JIZURA：已建立，但有幾點要注意：\n\n' + JZLOG.slice(0, 14).join('\n')); }
        var mf = comp ? jzMissingFonts() : [];
        if (mf.length) {
            s += ' / 字型替代 ' + mf.length; status.helpTip = '這台電腦沒有的字型：' + mf.join(', ');
            if (!fontNoted) {
                fontNoted = true;
                alert('JIZURA：這台電腦沒有下列字型，已改用相近的字型。\n\n' + mf.join('\n') +
                    '\n\n這些字型都能從 Google Fonts（fonts.google.com）免費安裝。安裝並重新啟動 After Effects 後重做，就會和網頁版相同。');
            }
        }
        if (comp && JZ_FONT_NOAPI && !fontNoted) {
            fontNoted = true;
            alert('JIZURA：這個版本的 After Effects（AE 2024 以前）無法確認字型是否已安裝，因此使用「字型」分頁指定的字型。\n\n要和網頁版使用相同字型，請安裝所用的字型（Google Fonts）並在「字型」分頁指定，或改用 AE 2024 以後的版本。');
        }
        status.text = s;
    }

    function moodKey() { var ix = ddMood.selection ? ddMood.selection.index : 0; return ix > 0 ? JZ_DATA.moodOrder[ix - 1] : null; }
    function doBuild(label) {
        var t0 = new Date().getTime();
        jzPut('mood', ddMood.selection ? ddMood.selection.index : 0); jzPut('palOn', cPal.value ? '1' : '0');
        for (var pf = 0; pf < palFields.length; pf++) jzPut('pal_' + palFields[pf].key, palFields[pf].e.text);
        jzPut('lyrics', lyr.text); jzPut('title', eTitle.text); jzPut('artist', eArtist.text); jzPut('style', ddStyle.selection.index);
        jzPut('size', ddSize.selection.index); jzPut('fps', ddFps.selection.index); jzPut('timing', rLayer.value ? 'layer' : rComp.value ? 'comp' : 'auto');
        jzPut('bpm', eBpm.text); jzPut('lineScale', eScale.text); jzPut('audio', cAudio.value ? '1' : '0'); jzPut('seed', eSeed.text);
        jzPut('twos', cTwos.value ? '1' : '0'); jzPut('flash', cFlash.value ? '1' : '0'); jzPut('hud', ddHud.selection.index);
        jzPut('extra', cExtra.value ? '1' : '0'); jzPut('wa', cWa.value ? '1' : '0'); jzPut('typo', cTypo.value ? '1' : '0'); jzPut('kinetic', cKin.value ? '1' : '0'); jzPut('horror', cHor.value ? '1' : '0'); jzPut('extra2', cX2.value ? '1' : '0'); jzPut('key', ddKey.selection.index); jzPut('center', cCenter.value ? '1' : '0'); jzPut('centerDir', ddCDir.selection ? ddCDir.selection.index : 0); jzPut('light', cLight.value ? '1' : '0'); jzPut('lang', ddLang.selection ? ddLang.selection.index : 0);
        var sl = [sMotion, sGlitch, sChroma, sDecor, sDensity, sTexture, sBg]; for (var k = 0; k < sl.length; k++) jzPut(sl[k].key, sl[k].value);
        var active = app.project.activeItem, W = 1920, H = 1080, fps = [24, 30, 60][ddFps.selection.index], dur = null;
        var sz = ddSize.selection.index;
        if (sz === 0) { if (active instanceof CompItem) { W = active.width; H = active.height; fps = active.frameRate; } }
        else { var wh = sizes[sz].split('×'); W = parseInt(wh[0], 10); H = parseInt(wh[1], 10); }
        var starts = null, mk, j;
        if (rLayer.value || rComp.value) {
            if (!(active instanceof CompItem)) { alert('要使用標記，請先開啟合成'); return; }
            try {
                if (rLayer.value) { if (!active.selectedLayers.length) { alert('請選擇含有標記的圖層'); return; } mk = active.selectedLayers[0].property('ADBE Marker'); }
                else mk = active.markerProperty;
                starts = []; for (j = 1; j <= mk.numKeys; j++) starts.push(mk.keyTime(j));
                if (!starts.length) { alert('找不到標記'); return; }
                dur = active.duration;
            } catch (e) { alert('無法讀取標記：' + e.toString()); return; }
        }
        var au = audioSel(cAudio.value); if (au && !dur) dur = null;
        var sw = switches(), en = jzMoodEnabled(moodKey(), parseInt(eSeed.text, 10) || 1, sw);
        var o = {
            lyrics: lyr.text, title: eTitle.text, artist: eArtist.text, style: JZ_DATA.styleOrder[ddStyle.selection.index], seed: parseInt(eSeed.text, 10) || 1,
            fx: { motion: sMotion.value / 100, glitch: sGlitch.value / 100, chroma: sChroma.value / 100, decor: sDecor.value / 100, density: sDensity.value / 100, texture: sTexture.value / 100, bgSwitch: sBg.value / 100, onTwos: cTwos.value, flash: cFlash.value, hud: false },
            width: W, height: H, fps: fps, bpm: parseFloat(eBpm.text) || 0, starts: starts, enabled: en, offset: 0.4, lineScale: parseFloat(eScale.text) || 1, duration: dur,
            extra: sw.extra, wa: sw.wa, typo: sw.typo, kinetic: sw.kinetic, horror: sw.horror, extra2: sw.extra2, lang: sw.lang, centerFree: cCenter.value, centerDir: ddCDir.selection && ddCDir.selection.index === 1 ? 'lr' : 'tb'
        };
        var st = JZ_DATA.styles[o.style];
        o.fx.hud = ddHud.selection.index === 1 ? true : ddHud.selection.index === 2 ? false : !!st.hud;
        var plan;
        try { plan = jzMakePlan(o); } catch (e1) { alert('計算編排時發生錯誤：' + e1.toString() + (e1.line ? ' (line ' + e1.line + ')' : '')); return; }
        if (!plan.cuts.length) { alert('歌詞是空的'); return; }
        plan.hud = o.fx.hud;
        if (cPal.value) {
            var pal = { accent: jzCleanHex(fAcc.e.text), ghostA: jzCleanHex(fGA.e.text), ghostB: jzCleanHex(fGB.e.text) };
            if (!pal.accent && !pal.ghostA && !pal.ghostB) jzWarn('無法讀取配色的值，因此保留風格原色（請用 #RRGGBB 格式）');
            else plan.style = jzStyleWithPalette(plan.style, pal);
        }
        var keyI = ddKey.selection ? ddKey.selection.index : 0;
        if (keyI > 0) { plan.keyBg = keyI === 1 ? 'green' : 'black'; plan.style = jzKeyStyle(plan.style); }
        status.text = '建立中… (' + plan.cuts.length + ' cuts)';
        runBuild(plan, { roles: roles(), audioItem: au ? au.item : null, audioStart: au ? au.start : 0, light: cLight.value }, 'JIZURA build', function (comp, job) {
            if (comp) { lastComp = comp; lastPlan = plan; }
            report(comp, t0, jobLabel(label, job));
        });
    }
    function jobLabel(label, job) { return job && job.cancelled ? '中止（' + job.done + ' / ' + job.total + ' 片段）' + (label ? ' ' + label : '') : label; }
    bBuild.onClick = function () { doBuild(''); };

    // おまかせ: roll every setting on the panel, show it, then build a fresh comp
    bOmk.onClick = function () {
        var r = jzOmakase(moodKey(), JZ_DATA.styleOrder[ddStyle.selection ? ddStyle.selection.index : 0], null, switches());
        ddStyle.selection = jzIndexOf(JZ_DATA.styleOrder, r.style);
        ddMood.selection = jzIndexOf(JZ_DATA.moodOrder, r.mood) + 1;
        var map = [[sMotion, 'motion'], [sGlitch, 'glitch'], [sChroma, 'chroma'], [sDecor, 'decor'], [sDensity, 'density'], [sTexture, 'texture'], [sBg, 'bgSwitch']];
        for (var q = 0; q < map.length; q++) if (r.fx[map[q][1]] != null) { map[q][0].value = Math.round(r.fx[map[q][1]] * 100); map[q][0].lbl.text = String(map[q][0].value); }
        cTwos.value = r.onTwos; cFlash.value = r.flash; ddHud.selection = r.hud; eSeed.text = String(r.seed);
        if (r.palette) { setPal(r.palette); cPal.value = true; } else { cPal.value = false; showStylePal(); }
        doBuild('隨機生成：' + JZ_DATA.styles[r.style].name + ' × ' + JZ_DATA.moods[r.mood].name + (r.palette ? '・隨機配色' : ''));
    };

    bJson.onClick = function () {
        var f = File.openDialog('JIZURA AE JSON', 'JSON:*.json', false);
        if (!f) return;
        var t0 = new Date().getTime(), plan;
        try { f.encoding = 'UTF-8'; f.open('r'); var s = f.read(); f.close(); plan = jzParseJSON(s); }
        catch (e) { alert('無法讀取 JSON：' + e.toString()); return; }
        if (!plan || !plan.cuts || !plan.style) { alert('這似乎不是 JIZURA 的 AE 用 JSON'); return; }
        var note = plan.aeNote ? String(plan.aeNote) : '';
        if (plan.version !== 2 && !note) note = '';
        var au = audioSel(cAudio2.value);
        status.text = '建立中… (' + plan.cuts.length + ' cuts)';
        // a line-range JSON starts part-way into the song: slide the song layer left by the same amount
        var off = +plan.audioOffset || 0;
        runBuild(plan, { roles: roles(), audioItem: au ? au.item : null, audioStart: au ? au.start - off : 0, light: cLight.value }, 'JIZURA build from JSON', function (comp, job) {
            if (comp) { lastComp = comp; lastPlan = plan; }
            if (JZ_FALLBACKS > 0) {
                note = (note ? note + ' / ' : '') + '這個面板沒有的手法 ' + JZ_FALLBACKS + ' 處以相近的手法製作';
                alert('JIZURA：這個 JSON 裡有這個面板無法製作的手法，共 ' + JZ_FALLBACKS + ' 處，已換成相近的手法。\n\n' + JZ_FALLBACK_KEYS.slice(0, 12).join(', ') +
                    '\n\n你使用的面板可能比網頁版舊。請換成最新的 JIZURA_AE.jsx（v' + JZ_PANEL_VERSION + '・' + jzPartsCount() + ' 個零件），並重新啟動 After Effects。');
            }
            report(comp, t0, jobLabel(note ? '有替換' : '', job));
            if (note) status.helpTip = note;
        });
    };
    bDiag.onClick = function () {
        if (!lastComp) { alert('請先建立合成（會檢查這個面板最後建立的合成）'); return; }
        var ok = false; try { ok = !!lastComp.name; } catch (e) { ok = false; }
        if (!ok) { alert('找不到最後建立的合成（可能已被刪除）'); return; }
        status.text = '診斷中…（可能需要幾十秒）';
        var r = jzDiagnose(lastComp, lastPlan, 120), path = jzSaveReport(r.text);
        status.text = '診斷：表達式錯誤 ' + r.errors + ' / ' + r.expressions + (r.partial ? '（只檢查一部分）' : '');
        alert('JIZURA 診斷：表達式共 ' + r.expressions + ' 個，其中錯誤 ' + r.errors + ' 個' + (r.partial ? '（因時間上限只檢查一部分）' : '') + '\n\n' +
            (path ? '已儲存報告：\n' + path : '無法儲存報告（請到偏好設定 → 指令碼與表達式，勾選「允許指令碼寫入檔案並存取網路」）。\n\n' + r.text.substr(0, 1500)));
    };

    win.onResizing = win.onResize = function () { try { this.layout.resize(); } catch (e) {} };
    if (win instanceof Window) { win.center(); win.show(); } else { win.layout.layout(true); win.layout.resize(); }
    return win;
}
