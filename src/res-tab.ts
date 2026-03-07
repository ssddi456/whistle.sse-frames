import './res-tab.css';

interface WhistleBridge {
  createRequest(options: {
    url: string;
    type: string;
    mode: string;
    headers?: Record<string, string>;
  }): (data: Record<string, unknown> | string, callback: (data: SSEResponse | null) => void) => void;
  addSessionActiveListener(callback: (item: SessionItem | null) => void): void;
  addSessionCompleteListener(callback: (item: SessionItem | null) => void): void;
}

interface SessionItem {
  id: string;
}

interface SSEEvent {
  event?: string;
  id?: string;
  data?: string;
  time?: number;
}

interface SSEResponse {
  events?: SSEEvent[];
}

declare global {
  interface Window {
    whistleBridge?: WhistleBridge;
  }
}

;(function () {
  const wb = window.whistleBridge;
  if (!wb) return;

  const statusEl = document.getElementById('status')!;
  const containerEl = document.getElementById('frames-container')!;
  const bodyEl = document.getElementById('frames-body')!;
  const countEl = document.getElementById('count')!;
  const refreshBtn = document.getElementById('refresh-btn')!;
  const detailPanel = document.getElementById('detail-panel')!;
  const detailTitle = document.getElementById('detail-title')!;
  const detailContent = document.getElementById('detail-content')!;
  const detailClose = document.getElementById('detail-close')!;

  let currentReqId: string | null = null;
  let currentEvents: SSEEvent[] = [];
  let selectedRow: HTMLTableRowElement | null = null;

  const fetchEvents = wb.createRequest({
    url: 'whistle.sse-frames/cgi-bin/sse-frames',
    type: 'post',
    mode: 'cancel',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  function escapeHtml(str: string): string {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime(ts?: number): string {
    if (!ts) return '';
    const d = new Date(ts);
    const h = d.getHours();
    const m = d.getMinutes();
    const s = d.getSeconds();
    const ms = d.getMilliseconds();
    return (
      (h < 10 ? '0' : '') + h + ':' +
      (m < 10 ? '0' : '') + m + ':' +
      (s < 10 ? '0' : '') + s + '.' +
      (ms < 100 ? (ms < 10 ? '00' : '0') : '') + ms
    );
  }

  function truncate(str: string | undefined, max: number): string {
    if (!str) return '';
    const s = str.replace(/[\r\n]+/g, ' ');
    return s.length > max ? s.substring(0, max) + '...' : s;
  }

  function tryPrettyJson(str: string): string {
    try {
      const obj = JSON.parse(str);
      return JSON.stringify(obj, null, 2);
    } catch {
      return str;
    }
  }

  function showDetail(idx: number): void {
    const evt = currentEvents[idx];
    if (!evt) return;

    detailTitle.textContent =
      '#' + (idx + 1) + '  [' + (evt.event || 'message') + ']' +
      (evt.id ? '  id=' + evt.id : '');
    detailContent.textContent = tryPrettyJson(evt.data || '');
    detailPanel.style.display = '';
  }

  function hideDetail(): void {
    detailPanel.style.display = 'none';
    if (selectedRow) {
      selectedRow.classList.remove('selected');
      selectedRow = null;
    }
  }

  function renderEvents(events?: SSEEvent[]): void {
    currentEvents = events || [];
    hideDetail();

    if (!events || !events.length) {
      statusEl.textContent = '暂无 SSE 事件';
      statusEl.style.display = '';
      containerEl.style.display = 'none';
      return;
    }

    statusEl.style.display = 'none';
    containerEl.style.display = '';
    countEl.textContent = '共 ' + events.length + ' 个事件';

    let html = '';
    for (let i = 0; i < events.length; i++) {
      const evt = events[i];
      const evtType = evt.event || 'message';
      const tagClass = evtType === 'message' ? 'event-tag msg' : 'event-tag';
      html +=
        '<tr data-idx="' + i + '">' +
        '<td class="col-idx">' + (i + 1) + '</td>' +
        '<td class="col-type"><span class="' + tagClass + '">' + escapeHtml(evtType) + '</span></td>' +
        '<td class="col-id">' + escapeHtml(evt.id || '') + '</td>' +
        '<td class="col-data"><span class="data-preview">' + escapeHtml(truncate(evt.data, 200)) + '</span></td>' +
        '<td class="col-time"><span class="time-col">' + formatTime(evt.time) + '</span></td>' +
        '</tr>';
    }
    bodyEl.innerHTML = html;
  }

  function loadEvents(): void {
    if (!currentReqId) return;
    statusEl.textContent = '加载中...';
    statusEl.style.display = '';
    containerEl.style.display = 'none';

    fetchEvents(JSON.stringify({ reqId: currentReqId }), function (data) {
      if (data && data.events) {
        renderEvents(data.events);
      } else {
        statusEl.textContent = '暂无 SSE 事件';
        statusEl.style.display = '';
        containerEl.style.display = 'none';
      }
    });
  }

  bodyEl.addEventListener('click', function (e: MouseEvent) {
    const tr = (e.target as HTMLElement).closest('tr');
    if (!tr) return;
    const idx = parseInt(tr.getAttribute('data-idx') || '', 10);
    if (isNaN(idx)) return;

    if (selectedRow) selectedRow.classList.remove('selected');
    tr.classList.add('selected');
    selectedRow = tr;
    showDetail(idx);
  });

  detailClose.addEventListener('click', hideDetail);
  refreshBtn.addEventListener('click', loadEvents);

  wb.addSessionActiveListener(function (item) {
    if (!item) {
      currentReqId = null;
      statusEl.textContent = '请选择抓包数据';
      statusEl.style.display = '';
      containerEl.style.display = 'none';
      hideDetail();
      return;
    }
    console.log('Session item: ', item);
    currentReqId = item.id;
    loadEvents();
  });

  wb.addSessionCompleteListener(function (item) {
    if (!item) return;
    if (item.id === currentReqId) {
      loadEvents();
    }
  });
})();
