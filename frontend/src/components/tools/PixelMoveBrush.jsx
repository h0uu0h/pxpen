/* eslint-disable react/prop-types */
import { useRef, useCallback, useEffect } from "react";

const PixelMoveBrush = ({ canvasRef, color, brushSize, isActive, onDraw }) => {
    const isDrawing = useRef(false);
    const lastPoint = useRef(null);

    const draw = useCallback(
        (x, y) => {
            if (!canvasRef.current || !isActive) return;

            const ctx = canvasRef.current.getContext("2d");
            const size = brushSize;

            // 获取笔刷区域的像素数据
            const imageData = ctx.getImageData(
                x - size / 2,
                y - size / 2,
                size,
                size
            );
            const data = imageData.data;

            // 将区域内所有像素设置为当前颜色
            for (let i = 0; i < data.length; i += 4) {
                // 只修改非完全透明的像素（可选）
                if (data[i + 3] > 0) {
                    const hexColor = color.startsWith("#")
                        ? color
                        : `#${color}`;
                    const r = parseInt(hexColor.slice(1, 3), 16);
                    const g = parseInt(hexColor.slice(3, 5), 16);
                    const b = parseInt(hexColor.slice(5, 7), 16);

                    data[i] = r; // R
                    data[i + 1] = g; // G
                    data[i + 2] = b; // B
                    data[i + 3] = 255; // A (完全不透明)
                }
            }

            // 将处理后的像素放回画布
            ctx.putImageData(imageData, x - size / 2, y - size / 2);

            // 通知父组件绘制完成
            if (onDraw) onDraw();
        },
        [canvasRef, color, brushSize, isActive, onDraw]
    );

    const handleMouseDown = useCallback(
        (e) => {
            if (!isActive) return;

            isDrawing.current = true;
            const rect = canvasRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            lastPoint.current = { x, y };
            draw(x, y);
        },
        [isActive, canvasRef, draw]
    );

    const handleMouseMove = useCallback(
        (e) => {
            if (!isDrawing.current || !isActive) return;

            const rect = canvasRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // 简单的线性插值，确保连续绘制
            if (lastPoint.current) {
                const steps = Math.max(
                    Math.abs(x - lastPoint.current.x),
                    Math.abs(y - lastPoint.current.y)
                );

                for (let i = 0; i <= steps; i++) {
                    const t = i / steps;
                    const ix =
                        lastPoint.current.x + (x - lastPoint.current.x) * t;
                    const iy =
                        lastPoint.current.y + (y - lastPoint.current.y) * t;
                    draw(ix, iy);
                }
            }

            lastPoint.current = { x, y };
        },
        [isActive, canvasRef, draw]
    );

    const handleMouseUp = useCallback(() => {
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

        return () => {
            canvas.removeEventListener("mousedown", handleMouseDown);
            canvas.removeEventListener("mousemove", handleMouseMove);
            canvas.removeEventListener("mouseup", handleMouseUp);
        };
    }, [canvasRef, handleMouseDown, handleMouseMove, handleMouseUp]);

    return null;
};

export default PixelMoveBrush;
