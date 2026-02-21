document.addEventListener('DOMContentLoaded', () => {
    // Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            const targetId = item.getAttribute('data-target');
            views.forEach(v => {
                v.classList.remove('active');
                if (v.id === targetId) {
                    v.classList.add('active');
                }
            });
        });
    });

    // Bottom Sheet Logic (Control Modal)
    const overlay = document.getElementById('control-overlay');
    const sheet = document.getElementById('control-sheet');
    const btnCloseSheet = document.getElementById('btn-close-sheet');
    const sheetTrainId = document.getElementById('sheet-train-id');

    // Spawn Sheet
    const spawnSheet = document.getElementById('spawn-sheet');
    const btnCloseSpawnSheet = document.getElementById('btn-close-spawn-sheet');

    const openSheet = (trainId) => {
        sheetTrainId.textContent = trainId;
        overlay.classList.add('active');
        sheet.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    const closeSheet = () => {
        sheet.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    const openSpawnSheet = () => {
        overlay.classList.add('active');
        spawnSheet.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    const closeSpawnSheet = () => {
        spawnSheet.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    overlay.addEventListener('click', () => {
        closeSheet();
        closeSpawnSheet();
    });

    if (btnCloseSheet) btnCloseSheet.addEventListener('click', closeSheet);
    if (btnCloseSpawnSheet) btnCloseSpawnSheet.addEventListener('click', closeSpawnSheet);

    // Spawn Train Button
    const btnSpawn = document.getElementById('btn-spawn-train-top');
    if (btnSpawn) {
        btnSpawn.addEventListener('click', openSpawnSheet);
    }

    // --- API INTEGRATION ---
    const sendCommand = async (commandName, args = {}) => {
        try {
            await fetch('api.php?action=add_command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cmd: commandName, args: args })
            });
        } catch (e) {
            console.error("Failed to send command:", e);
        }
    };

    // Confirm Spawn Button
    const btnConfirmSpawn = document.getElementById('btn-confirm-spawn');
    if (btnConfirmSpawn) {
        btnConfirmSpawn.addEventListener('click', () => {
            const wagons = document.getElementById('spawn-wagons').value;
            const path = document.getElementById('spawn-path').value;
            const liveryVal = document.getElementById('spawn-livery').value;

            sendCommand('spawn_train', { wagons: parseInt(wagons), path: parseInt(path), livery: liveryVal });
            closeSpawnSheet();
        });
    }

    // Bind API commands to control sheet buttons
    const btnDeleteTrain = document.querySelector('#control-sheet .btn-danger');
    if (btnDeleteTrain) {
        btnDeleteTrain.addEventListener('click', () => {
            sendCommand('remove_train', { id: sheetTrainId.textContent });
            closeSheet();
        });
    }

    const btnSpeed5 = document.querySelector('#control-sheet .btn-primary:not(.btn-block)');
    if (btnSpeed5 && btnSpeed5.textContent.includes('5 км/ч')) {
        btnSpeed5.addEventListener('click', () => {
            sendCommand('force_speed', { id: sheetTrainId.textContent, limit: 5 });
            closeSheet();
        });
    }

    const btnSpeedNorm = document.querySelector('#control-sheet .btn-success');
    if (btnSpeedNorm && btnSpeedNorm.textContent.includes('Нормально')) {
        btnSpeedNorm.addEventListener('click', () => {
            sendCommand('force_speed', { id: sheetTrainId.textContent, limit: 0 }); // 0 means reset override
            closeSheet();
        });
    }

    const btnHold = document.querySelector('#control-sheet .btn-outline');
    if (btnHold && btnHold.textContent.includes('Задержать')) {
        btnHold.addEventListener('click', () => {
            const holdTime = document.getElementById('hold-time-input').value;
            sendCommand('hold_train', { id: sheetTrainId.textContent, time: parseInt(holdTime) || 30 });
            closeSheet();
        });
    }


    // --- INTERVAL CONTROL BINDINGS ---
    const toggleInterval = document.getElementById('interval-toggle');
    if (toggleInterval) {
        toggleInterval.addEventListener('change', (e) => {
            sendCommand('toggle_interval_mode', { enabled: e.target.checked });
        });
    }

    const btnApplyInterval = document.querySelector('#view-intervals .btn-primary');
    if (btnApplyInterval) {
        btnApplyInterval.addEventListener('click', () => {
            const mins = document.querySelector('#view-intervals input[type="number"]:first-child').value;
            const secs = document.querySelector('#view-intervals input[type="number"]:last-child').value;
            sendCommand('set_global_interval', { mins: parseInt(mins), secs: parseInt(secs) });
        });
    }

    const btnResetSchedule = document.querySelector('#view-intervals .btn-outline');
    if (btnResetSchedule) {
        btnResetSchedule.addEventListener('click', () => {
            sendCommand('reset_schedule', {});
        });
    }

    // --- CONSOLE CONTROL BINDINGS ---
    const btnConsoleSend = document.getElementById('btn-console-send');
    const inputConsole = document.getElementById('console-input');

    const sendConsoleCommand = () => {
        const cmd = inputConsole.value.trim();
        if (cmd) {
            sendCommand('console_command', { cmd: cmd });
            inputConsole.value = '';
        }
    };

    if (btnConsoleSend) {
        btnConsoleSend.addEventListener('click', sendConsoleCommand);
    }

    if (inputConsole) {
        inputConsole.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendConsoleCommand();
        });
    }

    // POLLING STATE
    const container = document.getElementById('train-list-container');
    const statusContainer = document.getElementById('connection-status');
    const statusText = statusContainer.querySelector('.status-text');
    const intervalListSidebar = document.getElementById('interval-sidebar-list');
    const consoleOutput = document.getElementById('console-output');

    const updateStatus = (isOnline) => {
        if (isOnline) {
            statusContainer.classList.remove('offline');
            statusContainer.classList.add('online');
            statusText.textContent = 'Подключено';
        } else {
            statusContainer.classList.remove('online');
            statusContainer.classList.add('offline');
            statusText.textContent = 'Отключено';
        }
    };

    // We need to attach these to window so inline onclick works
    window.openSheet = openSheet;
    window.sendCommand = sendCommand;

    // Time formatter helper
    const formatTime = (seconds) => {
        if (!seconds || isNaN(seconds)) return "00:00";
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const renderStations = (stations) => {
        if (!intervalListSidebar || !stations) return;

        // Group stations by name
        const grouped = {};
        stations.forEach(st => {
            if (!grouped[st.name]) {
                grouped[st.name] = { path1: null, path2: null };
            }
            if (st.path === 1 || String(st.path) === "1") {
                grouped[st.name].path1 = st.time;
            } else if (st.path === 2 || String(st.path) === "2") {
                grouped[st.name].path2 = st.time;
            }
        });

        // Loop through the hardcoded li elements and update their text
        const items = intervalListSidebar.querySelectorAll('li[data-station]');
        items.forEach(li => {
            const stationKey = li.getAttribute('data-station');
            const p1 = li.querySelector('.interval-time.path1');
            const p2 = li.querySelector('.interval-time.path2');

            // Try to find matching data (game might send "Станция Спортивная" or just "Спортивная")
            let match = grouped[stationKey];
            if (!match) {
                // Fuzzy search
                for (const gName in grouped) {
                    if (gName.includes(stationKey) || stationKey.includes(gName)) {
                        match = grouped[gName];
                        break;
                    }
                }
            }

            if (match) {
                if (p1) {
                    p1.textContent = formatTime(match.path1);
                    p1.classList.toggle('inactive', !match.path1 && match.path1 !== 0);
                }
                if (p2) {
                    p2.textContent = formatTime(match.path2);
                    p2.classList.toggle('inactive', !match.path2 && match.path2 !== 0);
                }
            } else {
                // Zero out if no data
                if (p1) { p1.textContent = "00:00"; p1.classList.add('inactive'); }
                if (p2) { p2.textContent = "00:00"; p2.classList.add('inactive'); }
            }
        });
    };

    let lastConsoleLogCount = 0;
    const renderConsole = (logs) => {
        if (!consoleOutput) return;
        if (!logs) return;

        // Only update if there are new logs to prevent constant scrolling
        if (logs.length === lastConsoleLogCount && logs.length > 0) return;

        // Just rebuild the whole container since logs are capped at ~100 usually
        let html = '';
        logs.forEach(log => {
            html += `<span style="color: #666;">[${log.time}]</span> ${log.msg}\n`;
        });

        const isAtBottom = consoleOutput.scrollHeight - consoleOutput.scrollTop <= consoleOutput.clientHeight + 20;

        consoleOutput.innerHTML = html;
        lastConsoleLogCount = logs.length;

        // Auto-scroll to bottom if user wasn't scrolled up
        if (isAtBottom) {
            consoleOutput.scrollTop = consoleOutput.scrollHeight;
        }
    };

    const renderTrains = (trains) => {
        if (!trains || trains.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding: 20px; color: var(--text-muted); font-size: 0.95rem;">Нет активных поездов</div>';
            return;
        }

        // We use a DocumentFragment to avoid reflows
        const frag = document.createDocumentFragment();

        trains.forEach(t => {
            let signalClass = 'signal-green';
            if (t.signal && (t.signal.includes('Красный') || t.signal.includes('ПР'))) signalClass = 'signal-red';
            else if (t.signal && t.signal.includes('Желтый')) signalClass = 'signal-yellow';

            const card = document.createElement('div');
            card.className = 'card train-card';
            card.innerHTML = `
                <div class="card-header">
                    <span class="train-id">ID: ${t.id}</span>
                    <span class="status-badge ${t.speed > 0 ? 'status-driving' : 'status-stopped'}">${t.speed > 0 ? 'В движении' : 'На остановке'}</span>
                </div>
                <div class="card-body">
                    <div class="info-row">
                        <span class="info-label">Назначение</span>
                        <span class="info-value">${t.route || 'Не задано'}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Скорость</span>
                        <span class="info-value">${Math.round(t.speed || 0)} км/ч</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Частота (АРС)</span>
                        <span class="info-value">${t.ars || 'ОЧ'}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Светофор</span>
                        <span class="info-value ${signalClass}">${t.signal || 'Нет'}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Вагонов</span>
                        <span class="info-value">${t.wagons || 0}</span>
                    </div>
                </div>
                <div class="card-footer">
                    <button class="btn btn-primary" onclick="window.openSheet('${t.id}')">Управление</button>
                    <!-- Small quick delete trash icon -->
                    <button class="btn btn-outline btn-icon" onclick="window.sendCommand('remove_train', {id: '${t.id}'})" title="Удалить состав">
                        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            `;
            frag.appendChild(card);
        });

        container.innerHTML = '';
        container.appendChild(frag);
    };

    let isPolling = false;
    const pollState = async () => {
        if (isPolling) return;
        isPolling = true;

        try {
            const res = await fetch('api.php?action=get_state');
            if (res.ok) {
                const data = await res.json();

                // Check if data is fresh (last_update not older than 5 seconds)
                const now = Math.floor(Date.now() / 1000);
                const isFresh = data.last_update && (now - data.last_update < 5);

                updateStatus(isFresh);

                // Update badge track count
                const badge = document.querySelector('.view-header .badge');
                if (badge) badge.textContent = (data.trains || []).length;

                renderTrains(data.trains || []);
                renderStations(data.stations || []);
                renderConsole(data.logs || []);
            } else {
                updateStatus(false);
            }
        } catch (e) {
            updateStatus(false);
        } finally {
            isPolling = false;
        }
    };

    setInterval(pollState, 1500);
    pollState(); // Initial call
});
