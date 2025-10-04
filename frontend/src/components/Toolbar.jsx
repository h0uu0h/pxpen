/* eslint-disable react/prop-types */
import PxpLogo from "/pxp_dark.svg";

const Toolbar = ({
    activeTool,
    setActiveTool,
    brushColor,
    setBrushColor,
    brushSize,
    setBrushSize,
    onImageUpload,
    onClearCanvas,
    onResetView, // 新增
}) => {
    return (
        <div className="toolbar">
            <a href="https://vite.dev" target="_blank">
                <img src={PxpLogo} className="logo" alt="Pxp logo" />
            </a>

            <div className="tool-section">
                <h3>工具</h3>
                <div className="tool-buttons">
                    <button
                        className={activeTool === "pencil" ? "active" : ""}
                        onClick={() => setActiveTool("pencil")}>
                        铅笔
                    </button>
                    <button
                        className={activeTool === "pixelMove" ? "active" : ""}
                        onClick={() => setActiveTool("pixelMove")}>
                        像素移动
                    </button>
                    <button
                        className={activeTool === "eraser" ? "active" : ""}
                        onClick={() => setActiveTool("eraser")}>
                        橡皮擦
                    </button>
                </div>
            </div>

            <div className="tool-section">
                <h3>颜色</h3>
                <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                />
            </div>

            <div className="tool-section">
                <h3>笔刷大小</h3>
                <input
                    type="range"
                    min="1"
                    max="50"
                    value={brushSize}
                    onChange={(e) => setBrushSize(parseInt(e.target.value))}
                />
                <span>{brushSize}px</span>
            </div>

            <div className="tool-section">
                <h3>操作</h3>
                <div className="action-buttons">
                    <input
                        type="file"
                        accept="image/*"
                        onChange={onImageUpload}
                        id="image-upload"
                        style={{ display: "none" }}
                    />
                    <label htmlFor="image-upload" className="button">
                        上传图片
                    </label>
                    <button onClick={onClearCanvas}>清空画布</button>
                    <button onClick={onResetView}>重置视图</button>
                </div>
            </div>
        </div>
    );
};

export default Toolbar;
