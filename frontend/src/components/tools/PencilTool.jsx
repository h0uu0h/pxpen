/* eslint-disable react/prop-types */
import { useRef, useCallback, useEffect } from "react";

const ALLOWED_BUTTON = 0; // 0 = 鼠标左键
const PencilTool = ({
    canvasRef,
    containerRef,
    color,
    brushSize,
    isActive,
    scale,
    position,
}) => {
    const isDrawing = useRef(false);
    const lastPoint = useRef(null);

    // 获取鼠标在 Canvas 像素坐标
    const getMousePos = useCallback(
        (e) => {
            const canvas = canvasRef.current;
            const container = containerRef.current; // 新增

            if (!canvas || !container) return [0, 0];

            // 获取容器位置
            const containerRect = container.getBoundingClientRect();

            // 计算鼠标在容器内的位置
            const mouseX = e.clientX - containerRect.left;
            const mouseY = e.clientY - containerRect.top;

            // 考虑画布的平移和缩放
            const canvasX = (mouseX - position.x) / scale;
            const canvasY = (mouseY - position.y) / scale;

            // 确保坐标在画布范围内并正确取整
            const x = Math.max(
                0,
                Math.min(canvas.width - 1, Math.floor(canvasX))
            );
            const y = Math.max(
                0,
                Math.min(canvas.height - 1, Math.floor(canvasY))
            );

            return [x, y];
        },
        [canvasRef, containerRef, position, scale] // 更新依赖
    );

    // 绘制一个像素方块
    const drawPixel = useCallback(
        (x, y) => {
            const canvas = canvasRef.current;
            if (!canvas || !isActive) return;

            const ctx = canvas.getContext("2d");

            for (let dy = 0; dy < brushSize; dy++) {
                for (let dx = 0; dx < brushSize; dx++) {
                    const px = x + dx;
                    const py = y + dy;
                    if (
                        px >= 0 &&
                        px < canvas.width &&
                        py >= 0 &&
                        py < canvas.height
                    ) {
                        ctx.fillStyle = color;
                        ctx.fillRect(px, py, 1, 1);
                    }
                }
            }
        },
        [canvasRef, color, brushSize, isActive]
    );

    // Bresenham 直线算法
    const drawLine = useCallback(
        (x0, y0, x1, y1) => {
            const dx = Math.abs(x1 - x0);
            const dy = Math.abs(y1 - y0);
            const sx = x0 < x1 ? 1 : -1;
            const sy = y0 < y1 ? 1 : -1;
            let err = dx - dy;

            let currentX = x0;
            let currentY = y0;

            while (true) {
                drawPixel(currentX, currentY);
                if (currentX === x1 && currentY === y1) break;
                const e2 = 2 * err;
                if (e2 > -dy) {
                    err -= dy;
                    currentX += sx;
                }
                if (e2 < dx) {
                    err += dx;
                    currentY += sy;
                }
            }
        },
        [drawPixel]
    );

    const handleMouseDown = useCallback(
        (e) => {
            if (!isActive) return;
            if (e.button !== ALLOWED_BUTTON) return;
            isDrawing.current = true;
            const [x, y] = getMousePos(e);
            drawPixel(x, y);
            lastPoint.current = { x, y };
        },
        [isActive, getMousePos, drawPixel]
    );

    const handleMouseMove = useCallback(
        (e) => {
            if (!isDrawing.current || !isActive) return;

            const [x, y] = getMousePos(e);

            if (lastPoint.current) {
                drawLine(lastPoint.current.x, lastPoint.current.y, x, y);
            } else {
                drawPixel(x, y);
            }

            lastPoint.current = { x, y };
        },
        [isActive, getMousePos, drawPixel, drawLine]
    );

    const handleMouseUp = useCallback(() => {
        isDrawing.current = false;
        lastPoint.current = null;
    }, []);

    const handleMouseLeave = useCallback(() => {
        isDrawing.current = false;
        lastPoint.current = null;
    }, []);

    // 添加事件监听器
    useEffect(() => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        canvas.addEventListener("mousedown", handleMouseDown);
        canvas.addEventListener("mousemove", handleMouseMove);
        canvas.addEventListener("mouseup", handleMouseUp);
        canvas.addEventListener("mouseleave", handleMouseLeave);

        return () => {
            canvas.removeEventListener("mousedown", handleMouseDown);
            canvas.removeEventListener("mousemove", handleMouseMove);
            canvas.removeEventListener("mouseup", handleMouseUp);
            canvas.removeEventListener("mouseleave", handleMouseLeave);
        };
    }, [
        canvasRef,
        handleMouseDown,
        handleMouseMove,
        handleMouseUp,
        handleMouseLeave,
    ]);

    return null;
};

export default PencilTool;
