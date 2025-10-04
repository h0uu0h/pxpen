import { useRef, useEffect, useState, useCallback } from "react";
import PencilTool from "./tools/PencilTool";
import PixelMoveBrush from "./tools/PixelMoveBrush";
import EraserTool from "./tools/EraserTool";
import Toolbar from "./Toolbar";
import "./PixelArtEditor.css";

const PixelEditor = () => {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [activeTool, setActiveTool] = useState("pencil");
    const [brushColor, setBrushColor] = useState("#ff0000");
    const [brushSize, setBrushSize] = useState(1);
    const [scale, setScale] = useState(16);
    const [canvasSize, setCanvasSize] = useState({ width: 32, height: 32 });

    // 新增：画布平移和拖拽状态
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [isSpacePressed, setIsSpacePressed] = useState(false);
    const [isPanning, setIsPanning] = useState(false); // 新增：专门用于跟踪拖拽状态

    // 在 PixelEditor.jsx 中修改 generateBrushCursor 函数
    const generateBrushCursor = (size, color, scale, shape = "square") => {
        const cursorSize = size * scale + 4; // 留出边框
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = cursorSize;
        canvas.height = cursorSize;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.9;

        // 让绘制像素完美对齐屏幕像素栅格（关键）

        if (shape === "circle") {
            ctx.beginPath();
            ctx.arc(
                Math.floor(canvas.width / 2) ,
                Math.floor(canvas.height / 2) ,
                (size * scale) / 2,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else {
            const boxX = (canvas.width - size * scale) / 2 ;
            const boxY = (canvas.height - size * scale) / 2 ;
            const boxW = size * scale;
            const boxH = size * scale;

            ctx.strokeRect(boxX, boxY, boxW, boxH);
        }

        // ✅ 修复：热点应该精确到画笔的左上角，而不是中心
        const hotspotX = Math.floor((canvas.width - size * scale) / 2);
        const hotspotY = Math.floor((canvas.height - size * scale) / 2);

        const url = canvas.toDataURL("image/png");

        return `url(${url}) ${hotspotX} ${hotspotY}, crosshair`;
    };
    // 初始化画布
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");

        // 设置画布大小
        canvas.width = canvasSize.width;
        canvas.height = canvasSize.height;

        // 禁用图像平滑
        ctx.imageSmoothingEnabled = false;

        // 填充白色背景
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, [canvasSize]);

    // 键盘事件监听
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === "Space" && !isSpacePressed) {
                setIsSpacePressed(true);
                e.preventDefault(); // 防止页面滚动

                // 改变光标样式
                if (containerRef.current && !isDragging) {
                    containerRef.current.style.cursor = "grab";
                }
            }
        };

        const handleKeyUp = (e) => {
            if (e.code === "Space") {
                setIsSpacePressed(false);

                // 恢复光标样式
                if (containerRef.current && !isDragging) {
                    containerRef.current.style.cursor = "default";
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
        };
    }, [isSpacePressed, isDragging]);

    // 处理鼠标按下事件（开始拖拽）
    const handleMouseDown = useCallback(
        (e) => {
            // 检查是否按下空格键或鼠标中键
            if (isSpacePressed || e.button === 1) {
                setIsDragging(true);
                setIsPanning(true); // 设置为拖拽模式
                setDragStart({
                    x: e.clientX - position.x,
                    y: e.clientY - position.y,
                });
                e.preventDefault();
                e.stopPropagation(); // 阻止事件冒泡，防止工具组件接收事件

                // 改变光标样式
                if (containerRef.current) {
                    containerRef.current.style.cursor = "grabbing";
                }
            }
            // 如果不是拖拽模式，让工具组件处理事件
        },
        [isSpacePressed, position]
    );

    // 处理鼠标移动事件（拖拽中）
    const handleMouseMove = useCallback(
        (e) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragStart.x,
                    y: e.clientY - dragStart.y,
                });
                e.preventDefault();
                e.stopPropagation(); // 阻止事件冒泡
            }
        },
        [isDragging, dragStart]
    );

    // 处理鼠标抬起事件（结束拖拽）
    const handleMouseUp = useCallback(
        (e) => {
            if (isDragging) {
                setIsDragging(false);
                setIsPanning(false); // 退出拖拽模式

                // 恢复光标样式
                if (containerRef.current) {
                    containerRef.current.style.cursor = isSpacePressed
                        ? "grab"
                        : "default";
                }

                e.preventDefault();
                e.stopPropagation(); // 阻止事件冒泡
            }
        },
        [isDragging, isSpacePressed]
    );

    // 处理滚轮缩放
    const handleWheel = useCallback(
        (e) => {
            e.preventDefault();
            e.stopPropagation(); // 阻止事件冒泡

            const zoomIntensity = 0.1;
            const container = containerRef.current;
            const canvas = canvasRef.current;

            if (!container || !canvas) return;

            // 获取鼠标在容器内的相对位置
            const rect = container.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            // 计算鼠标在画布上的位置（考虑当前平移）
            const canvasX = (mouseX - position.x) / scale;
            const canvasY = (mouseY - position.y) / scale;

            // 计算新的缩放比例
            const wheel = e.deltaY < 0 ? 1 : -1;
            const zoom = Math.exp(wheel * zoomIntensity);
            const newScale = Math.max(0.1, Math.min(50, scale * zoom));

            // 计算新的位置，使鼠标指向的画布点保持在同一屏幕位置
            const newX = mouseX - canvasX * newScale;
            const newY = mouseY - canvasY * newScale;

            setScale(newScale);
            setPosition({ x: newX, y: newY });
        },
        [scale, position]
    );

    // 重置视图
    const resetView = useCallback(() => {
        const container = containerRef.current;
        if (!container) return;

        // ✅ 使用 offsetWidth/offsetHeight 获取容器的实时尺寸
        const containerWidth = container.offsetWidth;
        const containerHeight = container.offsetHeight;

        // 计算新缩放比例（根据容器宽高，保证画布能完整显示）
        const scaleX = (containerWidth * 0.9) / canvasSize.width; // 留出 10% 边距
        const scaleY = (containerHeight * 0.9) / canvasSize.height;
        // 确保缩放比例至少为 1，并设置一个上限，且为整数
        const targetScale = Math.floor(Math.min(scaleX, scaleY, 16));
        const newScale = Math.max(1, targetScale); // 确保缩放不小于 1

        // 用新缩放计算居中位置
        const newX = containerWidth / 2 - (canvasSize.width * newScale) / 2;
        const newY = containerHeight / 2 - (canvasSize.height * newScale) / 2;

        setScale(newScale);
        setPosition({ x: newX, y: newY });
    }, [canvasSize]);
    // 处理图片上传
    // 处理图片上传
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                setCanvasSize({ width: img.width, height: img.height });
                setTimeout(() => {
                    const canvas = canvasRef.current;
                    if (!canvas) return; // 再次检查 canvas 是否可用
                    const ctx = canvas.getContext("2d");
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resetView();
                }, 0);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    // 处理缩放变化（来自工具栏）
    const handleScaleChange = (e) => {
        const newScale = parseInt(e.target.value);
        setScale(newScale);
        resetView(); // 从工具栏改变缩放时重置位置
    };

    // 清空画布
    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    // 获取当前激活的工具组件
    const renderActiveTool = () => {
        // 如果是拖拽模式，不渲染任何工具
        if (isPanning) {
            return null;
        }

        const toolProps = {
            canvasRef,
            brushSize,
            isActive: !isSpacePressed && !isDragging, // 当空格按下时禁用工具
            scale,
            position,
            containerRef,
        };

        switch (activeTool) {
            case "pencil":
                return <PencilTool {...toolProps} color={brushColor} />;
            case "pixelMove":
                return <PixelMoveBrush {...toolProps} color={brushColor} />;
            case "eraser":
                return <EraserTool {...toolProps} />;
            default:
                return null;
        }
    };

    // 根据状态更新光标样式
    useEffect(() => {
        if (!containerRef.current) return;

        if (isSpacePressed || isDragging) {
            containerRef.current.style.cursor = isDragging
                ? "grabbing"
                : "grab";
            return;
        }

        if (activeTool === "pencil") {
            containerRef.current.style.cursor = generateBrushCursor(
                brushSize,
                brushColor,
                scale
            );
        } else if (activeTool === "eraser") {
            containerRef.current.style.cursor = generateBrushCursor(
                brushSize,
                "#000000",
                scale,
                "square"
            );
        } else {
            containerRef.current.style.cursor = "default";
        }
    }, [isSpacePressed, isDragging, activeTool, brushSize, brushColor, scale]);

    return (
        <div className="pixel-art-editor">
            <Toolbar
                activeTool={activeTool}
                setActiveTool={setActiveTool}
                brushColor={brushColor}
                setBrushColor={setBrushColor}
                brushSize={brushSize}
                setBrushSize={setBrushSize}
                scale={scale}
                onScaleChange={handleScaleChange}
                onImageUpload={handleImageUpload}
                onClearCanvas={clearCanvas}
                onResetView={resetView}
            />

            <div
                ref={containerRef}
                className="canvas-container"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp} // 鼠标离开时也结束拖拽
                onWheel={handleWheel}
                style={{
                    cursor: isSpacePressed ? "grab" : "default",
                    position: "relative",
                    overflow: "hidden",
                }}>
                <div
                    style={{
                        position: "absolute",
                        transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                        transformOrigin: "0 0",
                    }}>
                    <canvas
                        ref={canvasRef}
                        className="drawing-canvas"
                        style={{
                            imageRendering: "pixelated",
                            display: "block",
                            cursor: "inherit",
                        }}
                    />
                </div>
                {renderActiveTool()}
            </div>

            <div className="canvas-size">
                {canvasSize.width} × {canvasSize.height} 像素 倍率:{" "}
                {scale.toFixed(2)}x
            </div>
        </div>
    );
};

export default PixelEditor;
