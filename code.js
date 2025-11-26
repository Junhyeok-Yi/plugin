// A11Y Annotator - Main Thread (Figma API)
// 이 파일은 Figma의 메인 스레드에서 실행되며, Figma API에 접근할 수 있습니다.
// 네트워크 요청은 불가능하고, UI와는 postMessage로 통신합니다.

// UI 창 표시 (400x600 크기)
figma.showUI(__html__, { width: 400, height: 600 });

// UI로부터 메시지 수신 리스너
figma.ui.onmessage = async (msg) => {
  console.log('Received message:', msg.type);

  // Scan 버튼 클릭 시 - Frame의 Text 레이어 스캔
  if (msg.type === 'scan-frame') {
    const selection = figma.currentPage.selection[0];
    
    // Frame이 선택되었는지 확인
    if (!selection || (selection.type !== 'FRAME' && selection.type !== 'SECTION')) {
      figma.ui.postMessage({
        type: 'error',
        message: 'Frame 또는 Section을 선택해주세요.'
      });
      return;
    }

    // Frame 내 모든 Text 레이어 찾기
    const textNodes = selection.findAll(node => node.type === 'TEXT');
    
    // 이미지 레이어 찾기 (Alt text 필요)
    const imageNodes = selection.findAll(node => {
      if (node.type === 'RECTANGLE' || node.type === 'ELLIPSE' || node.type === 'POLYGON') {
        // fills가 이미지인지 확인
        const fills = node.fills;
        if (Array.isArray(fills) && fills.length > 0) {
          return fills.some(fill => fill.type === 'IMAGE');
        }
      }
      return false;
    });

    // UI로 스캔 결과 전송
    figma.ui.postMessage({
      type: 'scan-result',
      data: {
        frameName: selection.name,
        texts: textNodes.map(t => ({
          id: t.id,
          name: t.name,
          content: t.characters,
          fontSize: typeof t.fontSize === 'number' ? t.fontSize : 16,
          fontWeight: t.fontWeight,
          x: t.x,
          y: t.y,
          width: t.width,
          height: t.height
        })),
        images: imageNodes.map(img => ({
          id: img.id,
          name: img.name,
          x: img.x,
          y: img.y,
          width: img.width,
          height: img.height
        }))
      }
    });
  }

  // Annotation 생성 요청
  if (msg.type === 'create-annotations') {
    const { annotations } = msg;
    
    try {
      // 폰트 로드 (한글 + 영문 지원)
      await figma.loadFontAsync({ family: "Inter", style: "Regular" });
      
      const selection = figma.currentPage.selection[0];
      if (!selection) {
        figma.ui.postMessage({
          type: 'error',
          message: 'Frame을 선택해주세요.'
        });
        return;
      }

      // 기존 A11Y Annotations 그룹 찾기
      let annotationGroup = selection.findChild(node => node.name === '[A11Y Annotations]');
      
      // 그룹이 없으면 나중에 생성 (첫 annotation 추가 후)
      const createdAnnotations = [];
      
      // 각 annotation 생성
      for (const anno of annotations) {
        const annotationNode = await createAnnotation(anno, selection);
        if (annotationNode) {
          createdAnnotations.push(annotationNode);
        }
      }
      
      // 생성된 annotation들을 그룹으로 묶기
      if (createdAnnotations.length > 0) {
        if (!annotationGroup) {
          annotationGroup = figma.group(createdAnnotations, selection);
          annotationGroup.name = '[A11Y Annotations]';
          annotationGroup.locked = true;
        } else {
          // 기존 그룹이 있으면 그 안에 추가
          for (const node of createdAnnotations) {
            annotationGroup.appendChild(node);
          }
        }
      }

      figma.ui.postMessage({
        type: 'annotations-created',
        count: annotations.length
      });

      figma.notify(`✅ ${annotations.length}개의 annotation이 생성되었습니다.`);
      
    } catch (error) {
      figma.ui.postMessage({
        type: 'error',
        message: `Annotation 생성 오류: ${error.message}`
      });
    }
  }

  // 선택 변경 감지 활성화
  if (msg.type === 'init') {
    sendSelectionInfo();
  }
};

// Annotation 레이어 생성 함수
async function createAnnotation(anno, parentFrame) {
  // 대상 노드 찾기
  const targetNode = figma.getNodeById(anno.targetId);
  if (!targetNode) {
    console.warn(`Target node not found: ${anno.targetId}`);
    return null;
  }

  // Annotation 텍스트 생성
  const annotationText = figma.createText();
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  
  // 내용 설정
  annotationText.characters = `[A11Y] ${anno.label}`;
  annotationText.fontSize = 12;
  
  // 색상 설정 (타입별로 다른 색상)
  const colors = {
    heading: { r: 0, g: 0.67, b: 0.4 },      // 초록색
    'alt-text': { r: 1, g: 0.2, b: 0.33 },   // 빨간색
    landmark: { r: 0, g: 0.4, b: 1 },        // 파란색
    default: { r: 0.5, g: 0.5, b: 0.5 }      // 회색
  };
  
  const color = colors[anno.type] || colors.default;
  annotationText.fills = [{ type: 'SOLID', color }];
  
  // 위치 설정 (대상 노드 오른쪽 상단)
  annotationText.x = targetNode.x + targetNode.width + 10;
  annotationText.y = targetNode.y;
  
  // 배경 박스 생성 (가독성 향상)
  const bgRect = figma.createRectangle();
  bgRect.resize(annotationText.width + 8, annotationText.height + 4);
  bgRect.x = annotationText.x - 4;
  bgRect.y = annotationText.y - 2;
  bgRect.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.9 }];
  bgRect.strokes = [{ type: 'SOLID', color }];
  bgRect.strokeWeight = 2;
  bgRect.cornerRadius = 4;
  
  // 화살표 라인 생성 (대상 노드를 가리킴)
  const line = figma.createLine();
  line.x = targetNode.x + targetNode.width;
  line.y = targetNode.y + targetNode.height / 2;
  line.resize(10, 0);
  line.strokes = [{ type: 'SOLID', color }];
  line.strokeWeight = 2;
  
  // 그룹화 (parentFrame 내에서 생성)
  const group = figma.group([bgRect, annotationText, line], parentFrame);
  group.name = `[A11Y] ${anno.label}`;
  
  return group; // 생성된 그룹 반환
}

// 선택 변경 감지
figma.on('selectionchange', () => {
  sendSelectionInfo();
});

// 선택된 요소 정보를 UI로 전송
function sendSelectionInfo() {
  const selection = figma.currentPage.selection[0];
  
  if (selection && (selection.type === 'FRAME' || selection.type === 'SECTION')) {
    figma.ui.postMessage({
      type: 'selection-changed',
      data: {
        name: selection.name,
        type: selection.type,
        isValid: true
      }
    });
  } else {
    figma.ui.postMessage({
      type: 'selection-changed',
      data: {
        isValid: false
      }
    });
  }
}


